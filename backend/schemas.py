"""Pydantic schemas — validation & serialization."""

from datetime import datetime
from typing import Optional, Literal

from pydantic import BaseModel, EmailStr, Field, ConfigDict


# ─── Auth ────────────────────────────────────────────────────────────────────

class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    email: EmailStr
    password: str = Field(..., min_length=6, max_length=72)


class UserLogin(BaseModel):
    username: str
    password: str


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    username: str
    email: EmailStr
    created_at: datetime


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserOut


# ─── Expeditions (CRUD) ──────────────────────────────────────────────────────

LocationType = Literal["Пещеры", "Ферма"]
DifficultyType = Literal["Легко", "Средне", "Сложно", "Босс"]


class ExpeditionCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)
    location: LocationType
    difficulty: DifficultyType
    note: str = Field(default="", max_length=1000)
    loot: str = Field(default="", max_length=200)


class ExpeditionUpdate(BaseModel):
    title: Optional[str] = Field(None, min_length=1, max_length=120)
    location: Optional[LocationType] = None
    difficulty: Optional[DifficultyType] = None
    note: Optional[str] = Field(None, max_length=1000)
    loot: Optional[str] = Field(None, max_length=200)
    is_completed: Optional[bool] = None


class ExpeditionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    location: str
    difficulty: str
    note: str
    loot: str
    is_completed: bool
    created_at: datetime
    updated_at: datetime
    owner_id: int


# ─── Feedback ────────────────────────────────────────────────────────────────

class FeedbackCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=80)
    email: EmailStr
    message: str = Field(..., min_length=10, max_length=2000)


class FeedbackOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    email: EmailStr
    message: str
    created_at: datetime


# ─── Download counter ────────────────────────────────────────────────────────

class DownloadCountOut(BaseModel):
    count: int
