"""School Settings and Academic Session Management Endpoints."""

from typing import List
from fastapi import APIRouter, Depends, Path
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_active_user, require_permission
from app.models.user import User
from app.permissions.roles import Permission
from app.schemas.school import (
    SchoolSettingsOut,
    SchoolSettingsUpdate,
    AcademicSessionCreate,
    AcademicSessionOut,
)
from app.services import school_service

router = APIRouter(prefix="/api/settings", tags=["Settings"])


@router.get("/school", response_model=SchoolSettingsOut)
def get_school_profile(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Retrieve school profile, branding, logo, and active academic session."""
    return school_service.get_school_settings(db)


@router.put("/school", response_model=SchoolSettingsOut)
def update_school_profile(
    data: SchoolSettingsUpdate,
    current_user: User = Depends(require_permission(Permission.SETTINGS_MANAGE)),
    db: Session = Depends(get_db),
):
    """Update school name, logo, affiliation, or active academic session."""
    return school_service.update_school_settings(db, data)


@router.get("/sessions", response_model=List[AcademicSessionOut])
def list_academic_sessions(
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """List all configured academic sessions."""
    settings = school_service.get_school_settings(db)
    return settings.available_sessions


@router.post("/sessions", response_model=AcademicSessionOut)
def create_academic_session(
    data: AcademicSessionCreate,
    current_user: User = Depends(require_permission(Permission.SETTINGS_MANAGE)),
    db: Session = Depends(get_db),
):
    """Create a new academic session."""
    return school_service.add_academic_session(db, data)


@router.put("/sessions/{session_id}/set-current", response_model=SchoolSettingsOut)
def set_active_session(
    session_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.SETTINGS_MANAGE)),
    db: Session = Depends(get_db),
):
    """Set an academic session as current/active school session."""
    return school_service.set_current_academic_session(db, session_id)
