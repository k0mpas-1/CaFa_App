"""
CAFA — Full-stack web app
FastAPI + SQLite + JWT auth + CRUD journal
"""

from pathlib import Path

from fastapi import FastAPI, Depends, HTTPException, status, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from dotenv import load_dotenv

from .database import engine, Base, get_db, SessionLocal
from .models import User, Expedition, DownloadCounter, Feedback
from .schemas import (
    UserCreate,
    UserLogin,
    UserOut,
    Token,
    ExpeditionCreate,
    ExpeditionUpdate,
    ExpeditionOut,
    FeedbackCreate,
    FeedbackOut,
    DownloadCountOut,
)
from .auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user,
)

load_dotenv()

# ─── App ──────────────────────────────────────────────────────────────────────

app = FastAPI(
    title="CAFA API",
    description="Симулятор фермы и исследование пещер — backend",
    version="1.0.0",
)

# CORS — allow local frontend on port 4349 (and any origin for local demo)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://127.0.0.1:4349",
        "http://localhost:4349",
        "*",  # local demo
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FRONTEND_DIR = Path(__file__).resolve().parent.parent / "frontend"


# ─── Startup: create tables + seed ───────────────────────────────────────────

def seed_data():
    """Fill DB with demo data on first run."""
    db = SessionLocal()
    try:
        # Download counter
        if db.query(DownloadCounter).count() == 0:
            db.add(DownloadCounter(id=1, count=42))
            db.commit()

        # Demo user
        if db.query(User).filter(User.username == "demo").first() is None:
            demo = User(
                username="demo",
                email="demo@cafa.game",
                hashed_password=hash_password("demo123"),
            )
            db.add(demo)
            db.commit()
            db.refresh(demo)

            samples = [
                Expedition(
                    title="Спуск в Верхние гроты",
                    location="Пещеры",
                    difficulty="Легко",
                    note="Первая вылазка. Нашёл слизь и железную руду.",
                    loot="Слизь ×3, Железная руда ×2",
                    is_completed=True,
                    owner_id=demo.id,
                ),
                Expedition(
                    title="Посадка Глубинного корня",
                    location="Ферма",
                    difficulty="Легко",
                    note="Заложил грядку у кристалла. Поливать минеральной водой.",
                    loot="",
                    is_completed=False,
                    owner_id=demo.id,
                ),
                Expedition(
                    title="Кристальные шахты — разведка",
                    location="Пещеры",
                    difficulty="Средне",
                    note="Осторожно с хрупкими мостами. Нужен эликсир сопротивления.",
                    loot="Кристальная пыль ×1",
                    is_completed=False,
                    owner_id=demo.id,
                ),
                Expedition(
                    title="Крафт Зелья восстановления",
                    location="Ферма",
                    difficulty="Легко",
                    note="Корень + Слизь → зелье. Скрафтил 2 шт.",
                    loot="Зелье восстановления ×2",
                    is_completed=True,
                    owner_id=demo.id,
                ),
                Expedition(
                    title="Бой с Хранителем Глубин",
                    location="Пещеры",
                    difficulty="Босс",
                    note="Нужны эликсиры лавостойкости и сопротивления. Пока не готов.",
                    loot="",
                    is_completed=False,
                    owner_id=demo.id,
                ),
            ]
            db.add_all(samples)
            db.commit()
    finally:
        db.close()


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)
    seed_data()


# ─── Auth endpoints ──────────────────────────────────────────────────────────

@app.post("/api/register", response_model=Token, status_code=status.HTTP_201_CREATED)
def register(payload: UserCreate, db: Session = Depends(get_db)):
    if db.query(User).filter(User.username == payload.username).first():
        raise HTTPException(status_code=400, detail="Логин уже занят")
    if db.query(User).filter(User.email == payload.email).first():
        raise HTTPException(status_code=400, detail="Email уже зарегистрирован")

    user = User(
        username=payload.username,
        email=payload.email,
        hashed_password=hash_password(payload.password),
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    return Token(access_token=token, user=UserOut.model_validate(user))


@app.post("/api/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == payload.username).first()
    if not user or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Неверный логин или пароль")

    token = create_access_token({"sub": str(user.id)})
    return Token(access_token=token, user=UserOut.model_validate(user))


@app.get("/api/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_user)):
    return UserOut.model_validate(current_user)


# ─── Expeditions CRUD ────────────────────────────────────────────────────────

@app.get("/api/expeditions", response_model=list[ExpeditionOut])
def list_expeditions(
    location: str | None = Query(None, description="Фильтр: Пещеры | Ферма"),
    search: str | None = Query(None, description="Поиск по названию/заметке"),
    completed: bool | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    q = db.query(Expedition).filter(Expedition.owner_id == current_user.id)
    if location:
        q = q.filter(Expedition.location == location)
    if completed is not None:
        q = q.filter(Expedition.is_completed == completed)
    if search:
        like = f"%{search}%"
        q = q.filter(
            (Expedition.title.ilike(like)) | (Expedition.note.ilike(like))
        )
    items = q.order_by(Expedition.created_at.desc()).all()
    return [ExpeditionOut.model_validate(i) for i in items]


@app.post(
    "/api/expeditions",
    response_model=ExpeditionOut,
    status_code=status.HTTP_201_CREATED,
)
def create_expedition(
    payload: ExpeditionCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = Expedition(**payload.model_dump(), owner_id=current_user.id)
    db.add(exp)
    db.commit()
    db.refresh(exp)
    return ExpeditionOut.model_validate(exp)


@app.get("/api/expeditions/{exp_id}", response_model=ExpeditionOut)
def get_expedition(
    exp_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = (
        db.query(Expedition)
        .filter(Expedition.id == exp_id, Expedition.owner_id == current_user.id)
        .first()
    )
    if not exp:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    return ExpeditionOut.model_validate(exp)


@app.put("/api/expeditions/{exp_id}", response_model=ExpeditionOut)
def update_expedition(
    exp_id: int,
    payload: ExpeditionUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = (
        db.query(Expedition)
        .filter(Expedition.id == exp_id, Expedition.owner_id == current_user.id)
        .first()
    )
    if not exp:
        raise HTTPException(status_code=404, detail="Запись не найдена")

    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(exp, key, value)

    db.commit()
    db.refresh(exp)
    return ExpeditionOut.model_validate(exp)


@app.delete("/api/expeditions/{exp_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_expedition(
    exp_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    exp = (
        db.query(Expedition)
        .filter(Expedition.id == exp_id, Expedition.owner_id == current_user.id)
        .first()
    )
    if not exp:
        raise HTTPException(status_code=404, detail="Запись не найдена")
    db.delete(exp)
    db.commit()
    return None


# ─── Download counter ────────────────────────────────────────────────────────

@app.get("/api/downloads", response_model=DownloadCountOut)
def get_download_count(db: Session = Depends(get_db)):
    row = db.query(DownloadCounter).filter(DownloadCounter.id == 1).first()
    return DownloadCountOut(count=row.count if row else 0)


@app.post("/api/downloads/increment", response_model=DownloadCountOut)
def increment_download(db: Session = Depends(get_db)):
    row = db.query(DownloadCounter).filter(DownloadCounter.id == 1).first()
    if not row:
        row = DownloadCounter(id=1, count=0)
        db.add(row)
    row.count += 1
    db.commit()
    db.refresh(row)
    return DownloadCountOut(count=row.count)


# ─── Feedback ────────────────────────────────────────────────────────────────

@app.post("/api/feedback", response_model=FeedbackOut, status_code=status.HTTP_201_CREATED)
def create_feedback(payload: FeedbackCreate, db: Session = Depends(get_db)):
    fb = Feedback(**payload.model_dump())
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return FeedbackOut.model_validate(fb)


# ─── Static frontend ─────────────────────────────────────────────────────────
# Explicit routes so HTML/CSS/JS always resolve (no 404 on menu links)

ALLOWED_PAGES = {"index", "caves", "farm", "journal", "download"}


@app.get("/")
def serve_index():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/index.html")
def serve_index_html():
    return FileResponse(FRONTEND_DIR / "index.html")


@app.get("/caves.html")
def serve_caves():
    return FileResponse(FRONTEND_DIR / "caves.html")


@app.get("/farm.html")
def serve_farm():
    return FileResponse(FRONTEND_DIR / "farm.html")


@app.get("/journal.html")
def serve_journal():
    return FileResponse(FRONTEND_DIR / "journal.html")


@app.get("/download.html")
def serve_download():
    return FileResponse(FRONTEND_DIR / "download.html")


@app.get("/style.css")
def serve_css():
    return FileResponse(FRONTEND_DIR / "style.css", media_type="text/css")


@app.get("/script.js")
def serve_js():
    return FileResponse(
        FRONTEND_DIR / "script.js", media_type="application/javascript"
    )


# Optional: /static/... for assets
app.mount("/static", StaticFiles(directory=str(FRONTEND_DIR)), name="static")


if __name__ == "__main__":
    import os
    import uvicorn

    # Локально: http://127.0.0.1:4349
    # На Render/Amvera задаётся переменная PORT → слушаем 0.0.0.0
    port = int(os.getenv("PORT", "4349"))
    host = "0.0.0.0" if os.getenv("PORT") else "127.0.0.1"
    uvicorn.run("backend.main:app", host=host, port=port, reload=not bool(os.getenv("PORT")))
