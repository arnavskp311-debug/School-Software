"""Pydantic schemas for Student Admission & Enquiry Management."""

from datetime import date, datetime
from typing import List, Optional
from pydantic import BaseModel, EmailStr, Field

from app.models.admission import EnquiryStatus, ApplicationStatus, DocumentVerificationStatus


# ── Enquiry Schemas ───────────────────────────────────────────────────────────

class EnquiryBase(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=150)
    date_of_birth: date
    gender: str = Field(..., max_length=20)
    interested_class: str = Field(..., max_length=50)
    academic_session: str = Field("2025-26", max_length=20)
    previous_school: Optional[str] = None
    previous_class: Optional[str] = None

    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    guardian_name: Optional[str] = None
    contact_number: str = Field(..., min_length=7, max_length=25)
    alternate_contact: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None

    enquiry_source: str = "Walk-in"
    follow_up_date: Optional[date] = None
    assigned_to: Optional[str] = None
    remarks: Optional[str] = None


class EnquiryCreate(EnquiryBase):
    pass


class EnquiryUpdate(BaseModel):
    student_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    interested_class: Optional[str] = None
    academic_session: Optional[str] = None
    previous_school: Optional[str] = None
    previous_class: Optional[str] = None

    father_name: Optional[str] = None
    mother_name: Optional[str] = None
    guardian_name: Optional[str] = None
    contact_number: Optional[str] = None
    alternate_contact: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None

    enquiry_source: Optional[str] = None
    follow_up_date: Optional[date] = None
    assigned_to: Optional[str] = None
    remarks: Optional[str] = None
    status: Optional[EnquiryStatus] = None


class EnquiryOut(EnquiryBase):
    id: int
    enquiry_number: str
    status: EnquiryStatus
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


# ── Document Schemas ──────────────────────────────────────────────────────────

class DocumentOut(BaseModel):
    id: int
    application_id: int
    document_type: str
    original_filename: str
    content_type: str
    file_size: int
    verification_status: DocumentVerificationStatus
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    uploaded_at: datetime

    model_config = {"from_attributes": True}


class DocumentVerifyRequest(BaseModel):
    remarks: Optional[str] = None


class DocumentRejectRequest(BaseModel):
    rejection_reason: str = Field(..., min_length=3, max_length=500)


# ── Application Schemas ───────────────────────────────────────────────────────

class ApplicationBase(BaseModel):
    student_name: str = Field(..., min_length=2, max_length=150)
    date_of_birth: date
    gender: str = Field(..., max_length=20)
    nationality: str = "Indian"
    blood_group: Optional[str] = None
    category: str = "General"
    requested_class: str = Field(..., max_length=50)
    academic_session: str = "2025-26"
    previous_school: Optional[str] = None
    previous_class: Optional[str] = None

    father_name: Optional[str] = None
    father_occupation: Optional[str] = None
    mother_name: Optional[str] = None
    mother_occupation: Optional[str] = None
    guardian_name: Optional[str] = None
    contact_number: str = Field(..., min_length=7, max_length=25)
    alternate_contact: Optional[str] = None
    email: Optional[EmailStr] = None
    address: str

    emergency_contact: Optional[str] = None
    medical_info: Optional[str] = None
    special_requirements: Optional[str] = None


class ApplicationCreate(ApplicationBase):
    enquiry_id: Optional[int] = None


class ApplicationUpdate(BaseModel):
    student_name: Optional[str] = None
    date_of_birth: Optional[date] = None
    gender: Optional[str] = None
    nationality: Optional[str] = None
    blood_group: Optional[str] = None
    category: Optional[str] = None
    requested_class: Optional[str] = None
    academic_session: Optional[str] = None
    previous_school: Optional[str] = None
    previous_class: Optional[str] = None

    father_name: Optional[str] = None
    father_occupation: Optional[str] = None
    mother_name: Optional[str] = None
    mother_occupation: Optional[str] = None
    guardian_name: Optional[str] = None
    contact_number: Optional[str] = None
    alternate_contact: Optional[str] = None
    email: Optional[EmailStr] = None
    address: Optional[str] = None

    emergency_contact: Optional[str] = None
    medical_info: Optional[str] = None
    special_requirements: Optional[str] = None


class ApplicationOut(ApplicationBase):
    id: int
    application_number: str
    enquiry_id: Optional[int] = None
    status: ApplicationStatus
    submitted_at: Optional[datetime] = None
    reviewed_by: Optional[str] = None
    reviewed_at: Optional[datetime] = None
    review_remarks: Optional[str] = None
    approval_reason: Optional[str] = None
    admission_number: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    documents: List[DocumentOut] = []

    model_config = {"from_attributes": True}


class ApplicationReviewAction(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)
    remarks: Optional[str] = None


class ApplicationApproveAction(BaseModel):
    approval_reason: Optional[str] = "All criteria and documents verified."


# ── Student Schema ────────────────────────────────────────────────────────────

class StudentOut(BaseModel):
    id: int
    admission_number: str
    application_id: Optional[int] = None
    full_name: str
    date_of_birth: date
    gender: str
    current_class: str
    academic_session: str
    contact_number: str
    admission_date: date
    status: str

    model_config = {"from_attributes": True}


# ── Dashboard Summary Schema ──────────────────────────────────────────────────

class AdmissionDashboardSummary(BaseModel):
    total_enquiries: int
    new_enquiries: int
    applications_submitted: int
    under_review: int
    documents_pending: int
    approved_applications: int
    rejected_applications: int
    confirmed_admissions: int
    class_distribution: dict
    recent_enquiries: List[EnquiryOut]
    recent_applications: List[ApplicationOut]
