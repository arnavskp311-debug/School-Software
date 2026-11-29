"""SQLAlchemy ORM models for Student Admission & Enquiry Management."""

from datetime import datetime
from enum import Enum
from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Date,
    ForeignKey,
    Text,
    BigInteger,
    Enum as SQLEnum,
)
from sqlalchemy.orm import relationship

from app.core.database import Base


class EnquiryStatus(str, Enum):
    NEW = "NEW"
    CONTACTED = "CONTACTED"
    CONVERTED = "CONVERTED"
    CLOSED = "CLOSED"


class ApplicationStatus(str, Enum):
    DRAFT = "DRAFT"
    SUBMITTED = "SUBMITTED"
    UNDER_REVIEW = "UNDER_REVIEW"
    DOCUMENTS_PENDING = "DOCUMENTS_PENDING"
    CORRECTION_REQUIRED = "CORRECTION_REQUIRED"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"
    ADMISSION_CONFIRMED = "ADMISSION_CONFIRMED"


class DocumentVerificationStatus(str, Enum):
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"
    RESUBMISSION_REQUIRED = "RESUBMISSION_REQUIRED"


class AdmissionEnquiry(Base):
    __tablename__ = "admission_enquiries"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    enquiry_number = Column(String(50), unique=True, index=True, nullable=False)

    # Student info
    student_name = Column(String(150), nullable=False, index=True)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    interested_class = Column(String(50), nullable=False, index=True)
    academic_session = Column(String(20), nullable=False, default="2025-26")
    previous_school = Column(String(200), nullable=True)
    previous_class = Column(String(50), nullable=True)

    # Parent / Guardian info
    father_name = Column(String(150), nullable=True)
    mother_name = Column(String(150), nullable=True)
    guardian_name = Column(String(150), nullable=True)
    contact_number = Column(String(25), nullable=False, index=True)
    alternate_contact = Column(String(25), nullable=True)
    email = Column(String(150), nullable=True)
    address = Column(Text, nullable=True)

    # Enquiry details
    enquiry_source = Column(String(50), nullable=False, default="Walk-in")  # Walk-in, Phone, Website, Referral, Social media, Other
    follow_up_date = Column(Date, nullable=True)
    assigned_to = Column(String(100), nullable=True)
    remarks = Column(Text, nullable=True)
    status = Column(SQLEnum(EnquiryStatus), default=EnquiryStatus.NEW, nullable=False, index=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationship to application
    application = relationship("AdmissionApplication", back_populates="enquiry", uselist=False)


class AdmissionApplication(Base):
    __tablename__ = "admission_applications"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    application_number = Column(String(50), unique=True, index=True, nullable=False)
    enquiry_id = Column(Integer, ForeignKey("admission_enquiries.id"), nullable=True, unique=True)

    # Student details
    student_name = Column(String(150), nullable=False, index=True)
    date_of_birth = Column(Date, nullable=False)
    gender = Column(String(20), nullable=False)
    nationality = Column(String(50), default="Indian", nullable=False)
    blood_group = Column(String(10), nullable=True)
    category = Column(String(50), default="General", nullable=False)  # General, SC, ST, OBC, EWS
    requested_class = Column(String(50), nullable=False, index=True)
    academic_session = Column(String(20), nullable=False, default="2025-26", index=True)
    previous_school = Column(String(200), nullable=True)
    previous_class = Column(String(50), nullable=True)

    # Parent details
    father_name = Column(String(150), nullable=True)
    father_occupation = Column(String(100), nullable=True)
    mother_name = Column(String(150), nullable=True)
    mother_occupation = Column(String(100), nullable=True)
    guardian_name = Column(String(150), nullable=True)
    contact_number = Column(String(25), nullable=False)
    alternate_contact = Column(String(25), nullable=True)
    email = Column(String(150), nullable=True)
    address = Column(Text, nullable=False)

    # Additional details
    emergency_contact = Column(String(50), nullable=True)
    medical_info = Column(Text, nullable=True)
    special_requirements = Column(Text, nullable=True)

    # Status & Review
    status = Column(SQLEnum(ApplicationStatus), default=ApplicationStatus.DRAFT, nullable=False, index=True)
    submitted_at = Column(DateTime, nullable=True)
    reviewed_by = Column(String(100), nullable=True)
    reviewed_at = Column(DateTime, nullable=True)
    review_remarks = Column(Text, nullable=True)
    approval_reason = Column(Text, nullable=True)
    admission_number = Column(String(50), unique=True, nullable=True, index=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    enquiry = relationship("AdmissionEnquiry", back_populates="application")
    documents = relationship("AdmissionDocument", back_populates="application", cascade="all, delete-orphan")
    history = relationship("AdmissionStatusHistory", back_populates="application", cascade="all, delete-orphan")
    student = relationship("Student", back_populates="application", uselist=False)


class AdmissionDocument(Base):
    __tablename__ = "admission_documents"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    application_id = Column(Integer, ForeignKey("admission_applications.id"), nullable=False, index=True)

    document_type = Column(String(100), nullable=False)  # Photograph, Birth Certificate, Previous Report Card, Transfer Certificate, Address Proof, Parent ID
    original_filename = Column(String(255), nullable=False)
    stored_filename = Column(String(255), nullable=False, unique=True)
    content_type = Column(String(100), nullable=False)
    file_size = Column(BigInteger, nullable=False)

    verification_status = Column(SQLEnum(DocumentVerificationStatus), default=DocumentVerificationStatus.PENDING, nullable=False, index=True)
    verified_by = Column(String(100), nullable=True)
    verified_at = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)

    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationship
    application = relationship("AdmissionApplication", back_populates="documents")


class AdmissionStatusHistory(Base):
    __tablename__ = "admission_status_history"

    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    application_id = Column(Integer, ForeignKey("admission_applications.id"), nullable=False, index=True)

    previous_status = Column(String(50), nullable=True)
    new_status = Column(String(50), nullable=False)
    changed_by = Column(String(100), nullable=False)
    reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    application = relationship("AdmissionApplication", back_populates="history")
