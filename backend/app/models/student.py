"""SQLAlchemy ORM model for Students (created upon admission approval)."""

from datetime import datetime, date
from enum import Enum
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Date,
    ForeignKey,
    Text,
    Enum as SQLEnum,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


class StudentStatus(str, Enum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    ALUMNI = "ALUMNI"
    TRANSFERRED = "TRANSFERRED"


class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    admission_number = Column(String(50), unique=True, index=True, nullable=False)
    application_id = Column(Integer, ForeignKey("admission_applications.id"), unique=True, nullable=True)

    # Personal Information
    full_name = Column(String(150), nullable=False, index=True)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    nationality = Column(String(50), default="Indian", nullable=False)
    blood_group = Column(String(10), nullable=True)
    category = Column(String(50), default="General", nullable=False)

    # Academic Allotment
    current_class = Column(String(50), nullable=False, index=True)
    section = Column(String(10), nullable=True)
    roll_number = Column(String(20), nullable=True)
    academic_session = Column(String(20), nullable=False, default="2025-26", index=True)
    admission_date = Column(Date, default=date.today, nullable=False)

    # Parent / Guardian details
    father_name = Column(String(150), nullable=True)
    mother_name = Column(String(150), nullable=True)
    guardian_name = Column(String(150), nullable=True)
    contact_number = Column(String(25), nullable=False, index=True)
    alternate_contact = Column(String(25), nullable=True)
    email = Column(String(150), nullable=True)
    address = Column(Text, nullable=False)

    # Status
    status = Column(SQLEnum(StudentStatus), default=StudentStatus.ACTIVE, nullable=False, index=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationship to application
    application = relationship("AdmissionApplication", back_populates="student")
