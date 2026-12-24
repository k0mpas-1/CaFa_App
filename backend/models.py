"""SQLAlchemy ORM models."""

from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Boolean,
    DateTime,
    ForeignKey,
    CheckConstraint,
)
from sqlalchemy.orm import relationship

from .database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, nullable=False, index=True)
    email = Column(String(120), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    expeditions = relationship(
        "Expedition", back_populates="owner", cascade="all, delete-orphan"
    )


class Expedition(Base):
    """Журнал экспедиций / задач фермы и пещер — основной CRUD-объект."""

    __tablename__ = "expeditions"
    __table_args__ = (
        CheckConstraint(
            "location IN ('Пещеры', 'Ферма')", name="ck_location"
        ),
        CheckConstraint(
            "difficulty IN ('Легко', 'Средне', 'Сложно', 'Босс')",
            name="ck_difficulty",
        ),
    )

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String(120), nullable=False)
    location = Column(String(20), nullable=False)  # Пещеры | Ферма
    difficulty = Column(String(20), nullable=False)
    note = Column(Text, default="")
    loot = Column(String(200), default="")
    is_completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    owner_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    owner = relationship("User", back_populates="expeditions")


class DownloadCounter(Base):
    """Простой счётчик скачиваний демо."""

    __tablename__ = "download_counter"

    id = Column(Integer, primary_key=True)
    count = Column(Integer, default=0)


class Feedback(Base):
    """Баг-репорты / обратная связь (опционально)."""

    __tablename__ = "feedback"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(80), nullable=False)
    email = Column(String(120), nullable=False)
    message = Column(Text, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)
