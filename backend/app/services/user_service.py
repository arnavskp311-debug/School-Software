"""User service — CRUD and password operations."""

from passlib.context import CryptContext
from sqlalchemy.orm import Session

from app.models.user import User
from app.permissions.roles import Role

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(plain: str) -> str:
    return pwd_context.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)


def get_user_by_username(db: Session, username: str) -> User | None:
    return db.query(User).filter(User.username == username).first()


def get_user_by_email(db: Session, email: str) -> User | None:
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: int) -> User | None:
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_username_or_email(db: Session, identifier: str) -> User | None:
    return (
        db.query(User)
        .filter((User.username == identifier) | (User.email == identifier))
        .first()
    )


def authenticate_user(db: Session, identifier: str, password: str) -> User | None:
    """Return User if credentials are valid, else None."""
    user = get_user_by_username_or_email(db, identifier)
    if not user:
        return None
    if not verify_password(password, user.password_hash):
        return None
    return user


def create_user(
    db: Session,
    username: str,
    email: str,
    full_name: str,
    plain_password: str,
    role: Role = Role.TEACHER,
    is_active: bool = True,
) -> User:
    user = User(
        username=username,
        email=email,
        full_name=full_name,
        password_hash=hash_password(plain_password),
        role=role,
        is_active=is_active,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
