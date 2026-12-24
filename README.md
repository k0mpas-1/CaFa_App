# CAFA — Full-Stack Web Application

**Симулятор фермы и исследование пещер**  
Статический промо-сайт превращён в полноценное веб-приложение с бэкендом, БД и авторизацией.

## Стек

| Слой | Технологии |
|------|------------|
| Backend | Python 3, FastAPI, Uvicorn, SQLAlchemy |
| Database | SQLite (`cafa.db`, создаётся автоматически) |
| Auth | JWT (python-jose) + bcrypt (passlib) |
| Frontend | HTML / CSS / Vanilla JS (fetch API) |
| Validation | Pydantic |

## Структура проекта

```
cafa-app/
├── backend/
│   ├── __init__.py
│   ├── main.py          # FastAPI app, endpoints, static serving
│   ├── database.py      # SQLAlchemy engine + session
│   ├── models.py        # ORM: User, Expedition, DownloadCounter, Feedback
│   ├── schemas.py       # Pydantic models
│   └── auth.py          # JWT + password hashing
├── frontend/
│   ├── index.html
│   ├── caves.html
│   ├── farm.html
│   ├── journal.html     # CRUD-журнал экспедиций
│   ├── download.html
│   ├── style.css
│   └── script.js
├── requirements.txt
├── start.bat            # запуск в 1 клик (Windows)
├── .env.example         # пример настроек (скопируйте в .env при желании)
├── .gitignore           # исключает .env, *.db, venv/, __pycache__/
└── README.md
```

> Файлы `.env` и `cafa.db` **не** попадают в GitHub (см. `.gitignore`).  
> Без `.env` проект запускается из коробки: `SECRET_KEY` берётся из значения по умолчанию в `auth.py`.

---

## Запуск после скачивания с GitHub (порт 4349)

### Windows — основной способ: 1 клик

1. На GitHub: **Code → Download ZIP** → распакуйте архив.
2. Откройте папку `cafa-app` (или `cafa-app-main`).
3. **Дважды щёлкните** по файлу **`start.bat`**.

Скрипт сам:
- создаст `venv` (если его ещё нет);
- установит зависимости из `requirements.txt`;
- откроет браузер на **http://127.0.0.1:4349**;
- запустит сервер на порту **4349**.

Окно консоли **не закрывайте**, пока работаете с сайтом.  
Остановка сервера: в этом окне нажмите **Ctrl+C**.

> Нужен установленный Python 3 с галочкой «Add python.exe to PATH» при установке.  
> Если `python` не находится — установите Python с [python.org](https://www.python.org/downloads/) и повторите.

Swagger (документация API): **http://127.0.0.1:4349/docs**

### Демо-аккаунт

При первом запуске автоматически создаётся база и тестовые данные:

| Поле   | Значение  |
|--------|-----------|
| Логин  | `demo`    |
| Пароль | `demo123` |

---

### Альтернатива: VS Code / PowerShell

1. Откройте папку проекта в VS Code (*File → Open Folder…*).
2. Terminal → New Terminal.
3. Если PowerShell ругается на ExecutionPolicy:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

4. Команды:

```powershell
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn backend.main:app --reload --host 127.0.0.1 --port 4349
```

Браузер: **http://127.0.0.1:4349**

## Linux / macOS

```bash
cd cafa-app
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
uvicorn backend.main:app --reload --host 127.0.0.1 --port 4349
```

---

## Функционал

### Авторизация
- Регистрация (логин, email, пароль)
- Вход → JWT-токен в `localStorage`
- Отображение текущего пользователя в шапке + кнопка «Выйти»
- Пароли **никогда** не хранятся в открытом виде (bcrypt)

### Журнал экспедиций (полный CRUD)
Страница **Журнал** (`/journal.html`):

| Операция | Метод | Описание |
|----------|-------|----------|
| **Create** | POST `/api/expeditions` | Форма добавления записи |
| **Read**   | GET `/api/expeditions` | Список с фильтрами (локация, статус, поиск) |
| **Update** | PUT `/api/expeditions/{id}` | Редактирование + кнопка «Выполнено» |
| **Delete** | DELETE `/api/expeditions/{id}` | Удаление записи |

Пользователь видит и меняет **только свои** записи.

### Дополнительно
- Счётчик скачиваний демо (хранится в БД)
- Форма обратной связи → сохранение в таблицу `feedback`
- Все страницы референса сохранены (Главная, Пещеры, Ферма, Скачать)

## Безопасность

| Угроза | Защита |
|--------|--------|
| Хранение паролей | `passlib[bcrypt]` — хеш в БД, никогда не отдаётся API |
| SQL-инъекции | SQLAlchemy ORM / параметризованные запросы |
| XSS | `textContent` вместо `innerHTML` при выводе пользовательских данных |
| Неавторизованный доступ | JWT + проверка `owner_id` на каждом CRUD-эндпоинте |
| Валидация | Pydantic (длина строк, типы, email) |
| Секреты | `.env` в `.gitignore`; без `.env` — безопасный fallback `SECRET_KEY` |
| CORS | `CORSMiddleware` (порт 4349) |

## API (кратко)

```
POST   /api/register
POST   /api/login
GET    /api/me

GET    /api/expeditions?location=&search=&completed=
POST   /api/expeditions
GET    /api/expeditions/{id}
PUT    /api/expeditions/{id}
DELETE /api/expeditions/{id}

GET    /api/downloads
POST   /api/downloads/increment
POST   /api/feedback
```

---

© 2026 CAFA — учебный full-stack проект

## Деплой на Render / Amvera (бесплатный хостинг)

1. Залейте репозиторий на GitHub (без `.env` и `*.db` — они в `.gitignore`).
2. Создайте Web Service и укажите:
   - **Build**: `pip install -r requirements.txt`
   - **Start**: `uvicorn backend.main:app --host 0.0.0.0 --port $PORT`
3. (Опционально) Environment: `SECRET_KEY` = любая длинная строка.

Сайт откроется по выданному URL. API-запросы идут по относительным путям `/api/...`, CORS не мешает.
