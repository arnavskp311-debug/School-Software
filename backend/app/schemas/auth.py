"""Pydantic schemas for auth/user."""

from datetime import datetime

from pydantic import BaseModel, EmailStr, field_validator

from app.permissions.roles import Permission, Role, get_permissions_for_role


# ── Auth ──────────────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str          # accepts username OR email
    password: str

    @field_validator("username", "password")
    @classmethod
    def not_empty(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Field must not be empty")
        return v.strip()


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int          # seconds


# ── User ──────────────────────────────────────────────────────────────────────

class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: Role
    is_active: bool
    created_at: datetime
    permissions: list[str]

    model_config = {"from_attributes": True}

    @classmethod
    def from_orm_with_permissions(cls, user: "UserOut") -> "UserOut":
        return cls.model_validate(user)


class UserCreate(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    password: str
    role: Role = Role.TEACHER

    @field_validator("password")
    @classmethod
    def password_min_length(cls, v: str) -> str:
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters")
        return v


class UserUpdate(BaseModel):
    full_name: str | None = None
    email: EmailStr | None = None
    role: Role | None = None
    is_active: bool | None = None


# ── Helper to build UserOut from a DB User row ────────────────────────────────

def build_user_out(db_user) -> dict:
    perms = [p.value for p in get_permissions_for_role(db_user.role)]
    return {
        "id": db_user.id,
        "username": db_user.username,
        "email": db_user.email,
        "full_name": db_user.full_name,
        "role": db_user.role,
        "is_active": db_user.is_active,
        "created_at": db_user.created_at,
        "permissions": perms,
    }
