"""Core school setup models — Day 1 skeleton.

Only the essential tables needed to verify DB initialisation.
Full entity models will be added day by day as each module is built.
"""

from datetime import datetime

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class School(Base):
    """Represents the school configuration."""

    __tablename__ = "schools"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, default="Shaheed Rajpal DAV Public School")
    code: Mapped[str | None] = mapped_column(String(50), nullable=True, default="DL-004")
    logo_text: Mapped[str | None] = mapped_column(String(10), nullable=True, default="SR")
    logo_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    address: Mapped[str | None] = mapped_column(Text, nullable=True, default="Dayanand Vihar, Delhi - 110092")
    phone: Mapped[str | None] = mapped_column(String(50), nullable=True, default="+91 11 2237 0367")
    email: Mapped[str | None] = mapped_column(String(255), nullable=True, default="contact@srdav.edu.in")
    affiliation: Mapped[str | None] = mapped_column(String(100), nullable=True, default="CBSE Affiliated")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    academic_sessions: Mapped[list["AcademicSession"]] = relationship(
        back_populates="school", cascade="all, delete-orphan"
    )


class AcademicSession(Base):
    """Tracks a school year / academic session (e.g. 2026–27)."""

    __tablename__ = "academic_sessions"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    school_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("schools.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(50), nullable=False)  # e.g. "2026-27"
    start_date: Mapped[str | None] = mapped_column(String(10), nullable=True)  # ISO date
    end_date: Mapped[str | None] = mapped_column(String(10), nullable=True)
    is_current: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow, nullable=False
    )

    school: Mapped["School"] = relationship(back_populates="academic_sessions")
