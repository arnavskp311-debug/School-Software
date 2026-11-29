"""Authentication endpoints — login, me, logout."""

from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.database import get_db
from app.core.dependencies import get_current_active_user
from app.core.security import create_access_token
from app.models.user import User
from app.permissions.roles import get_permissions_for_role
from app.schemas.auth import LoginRequest, TokenResponse, UserOut, build_user_out
from app.services.user_service import authenticate_user

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/login", response_model=TokenResponse)
def login(
    form_data: OAuth2PasswordRequestForm = Depends(),
    db: Session = Depends(get_db),
):
    """Authenticate with username/email + password; returns a JWT access token."""
    user = authenticate_user(db, form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact the administrator.",
        )

    expires = timedelta(minutes=settings.access_token_expire_minutes)
    token = create_access_token(
        subject=user.id,
        extra_claims={"role": user.role.value, "username": user.username},
        expires_delta=expires,
    )
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=int(expires.total_seconds()),
    )


@router.post("/login/json", response_model=TokenResponse)
def login_json(
    payload: LoginRequest,
    db: Session = Depends(get_db),
):
    """JSON login endpoint (for the frontend fetch call)."""
    user = authenticate_user(db, payload.username, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact the administrator.",
        )

    expires = timedelta(minutes=settings.access_token_expire_minutes)
    token = create_access_token(
        subject=user.id,
        extra_claims={"role": user.role.value, "username": user.username},
        expires_delta=expires,
    )
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=int(expires.total_seconds()),
    )


@router.get("/me", response_model=UserOut)
def me(current_user: User = Depends(get_current_active_user)):
    """Return the authenticated user's profile and permissions."""
    return UserOut(**build_user_out(current_user))


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout():
    """Client-side logout — instruct the frontend to discard the token."""
    # With stateless JWT, server-side logout means dropping the token client-side.
    # For production: implement a token blacklist / short-lived tokens + refresh tokens.
    return None
