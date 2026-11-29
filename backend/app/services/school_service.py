"""Service for managing configurable School Profile and Academic Sessions."""

from typing import List, Tuple
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.models.school import School, AcademicSession
from app.schemas.school import SchoolSettingsUpdate, AcademicSessionCreate, SchoolSettingsOut, AcademicSessionOut


def get_or_create_default_school(db: Session) -> School:
    """Retrieve existing school record or bootstrap default Shaheed Rajpal DAV profile."""
    school = db.query(School).first()
    if not school:
        school = School(
            name="Shaheed Rajpal DAV Public School",
            code="DL-004",
            logo_text="SR",
            logo_url=None,
            address="Dayanand Vihar, Delhi - 110092",
            phone="+91 11 2237 0367",
            email="contact@srdav.edu.in",
            affiliation="CBSE Affiliated (DL-004)",
            is_active=True,
        )
        db.add(school)
        db.commit()
        db.refresh(school)

        # Create default sessions: 2025-26 (current) and 2026-27
        s1 = AcademicSession(
            school_id=school.id,
            name="2025-26",
            start_date="2025-04-01",
            end_date="2026-03-31",
            is_current=True,
        )
        s2 = AcademicSession(
            school_id=school.id,
            name="2026-27",
            start_date="2026-04-01",
            end_date="2027-03-31",
            is_current=False,
        )
        db.add_all([s1, s2])
        db.commit()
        db.refresh(school)

    return school


def get_current_session_name(db: Session) -> str:
    """Helper to get the active academic session name (default '2025-26')."""
    school = get_or_create_default_school(db)
    current_session = (
        db.query(AcademicSession)
        .filter(AcademicSession.school_id == school.id, AcademicSession.is_current == True)
        .first()
    )
    if current_session:
        return current_session.name
    return "2025-26"


def get_school_settings(db: Session) -> SchoolSettingsOut:
    """Return school settings with current academic session and list of available sessions."""
    school = get_or_create_default_school(db)
    sessions = (
        db.query(AcademicSession)
        .filter(AcademicSession.school_id == school.id)
        .order_by(AcademicSession.name.asc())
        .all()
    )
    curr_sess = next((s.name for s in sessions if s.is_current), "2025-26")

    return SchoolSettingsOut(
        id=school.id,
        name=school.name,
        code=school.code or "DL-004",
        logo_text=school.logo_text or "SR",
        logo_url=school.logo_url,
        address=school.address,
        phone=school.phone,
        email=school.email,
        affiliation=school.affiliation or "CBSE Affiliated",
        current_session=curr_sess,
        available_sessions=[AcademicSessionOut.model_validate(s) for s in sessions],
    )


def update_school_settings(db: Session, data: SchoolSettingsUpdate) -> SchoolSettingsOut:
    """Update school name, logo, contact, or switch current academic session."""
    school = get_or_create_default_school(db)

    update_dict = data.model_dump(exclude_unset=True)
    current_session_name = update_dict.pop("current_session", None)

    for field, val in update_dict.items():
        setattr(school, field, val)

    if current_session_name:
        # Unset previous current
        db.query(AcademicSession).filter(AcademicSession.school_id == school.id).update({"is_current": False})
        # Set or create session
        session = (
            db.query(AcademicSession)
            .filter(AcademicSession.school_id == school.id, AcademicSession.name == current_session_name)
            .first()
        )
        if session:
            session.is_current = True
        else:
            session = AcademicSession(
                school_id=school.id,
                name=current_session_name,
                is_current=True,
            )
            db.add(session)

    db.commit()
    db.refresh(school)
    return get_school_settings(db)


def add_academic_session(db: Session, data: AcademicSessionCreate) -> AcademicSessionOut:
    """Create a new academic session for the school."""
    school = get_or_create_default_school(db)

    # Check duplicate
    existing = (
        db.query(AcademicSession)
        .filter(AcademicSession.school_id == school.id, AcademicSession.name == data.name)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Academic session '{data.name}' already exists",
        )

    if data.is_current:
        db.query(AcademicSession).filter(AcademicSession.school_id == school.id).update({"is_current": False})

    session = AcademicSession(
        school_id=school.id,
        name=data.name,
        start_date=data.start_date,
        end_date=data.end_date,
        is_current=data.is_current,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return AcademicSessionOut.model_validate(session)


def set_current_academic_session(db: Session, session_id: int) -> SchoolSettingsOut:
    """Switch the current active academic session."""
    school = get_or_create_default_school(db)

    session = (
        db.query(AcademicSession)
        .filter(AcademicSession.school_id == school.id, AcademicSession.id == session_id)
        .first()
    )
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Academic session not found")

    db.query(AcademicSession).filter(AcademicSession.school_id == school.id).update({"is_current": False})
    session.is_current = True
    db.commit()
    return get_school_settings(db)
