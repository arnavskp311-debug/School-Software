"""Business logic and database transactions for Admission & Enquiry Management."""

import os
import uuid
import re
from datetime import datetime, date
from typing import List, Optional, Tuple
from fastapi import UploadFile, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_, func

from app.models.admission import (
    AdmissionEnquiry,
    AdmissionApplication,
    AdmissionDocument,
    AdmissionStatusHistory,
    EnquiryStatus,
    ApplicationStatus,
    DocumentVerificationStatus,
)
from app.models.student import Student, StudentStatus
from app.models.user import User
from app.schemas.admission import (
    EnquiryCreate,
    EnquiryUpdate,
    ApplicationCreate,
    ApplicationUpdate,
)

# Upload storage directory outside publicly accessible web roots
UPLOAD_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "uploads", "admissions"))
os.makedirs(UPLOAD_DIR, exist_ok=True)

ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}
ALLOWED_MIME_TYPES = {"application/pdf", "image/jpeg", "image/png", "image/jpg"}
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


# ── Unique Identifier Generators ──────────────────────────────────────────────

def generate_enquiry_number(db: Session, session_prefix: str = "2025") -> str:
    count = db.query(AdmissionEnquiry).count() + 1
    return f"ENQ-{session_prefix}-{count:04d}"


def generate_application_number(db: Session, session_prefix: str = "2025") -> str:
    count = db.query(AdmissionApplication).count() + 1
    return f"APP-{session_prefix}-{count:04d}"


def generate_admission_number(db: Session, session_prefix: str = "2025") -> str:
    count = db.query(Student).count() + 1
    return f"ADM-{session_prefix}-{count:04d}"


# ── Enquiry Management ────────────────────────────────────────────────────────

def create_enquiry(db: Session, data: EnquiryCreate) -> AdmissionEnquiry:
    session_year = data.academic_session.split("-")[0] if "-" in data.academic_session else "2025"
    enquiry_number = generate_enquiry_number(db, session_year)

    enquiry = AdmissionEnquiry(
        enquiry_number=enquiry_number,
        student_name=data.student_name,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        interested_class=data.interested_class,
        academic_session=data.academic_session,
        previous_school=data.previous_school,
        previous_class=data.previous_class,
        father_name=data.father_name,
        mother_name=data.mother_name,
        guardian_name=data.guardian_name,
        contact_number=data.contact_number,
        alternate_contact=data.alternate_contact,
        email=str(data.email) if data.email else None,
        address=data.address,
        enquiry_source=data.enquiry_source,
        follow_up_date=data.follow_up_date,
        assigned_to=data.assigned_to,
        remarks=data.remarks,
        status=EnquiryStatus.NEW,
    )
    db.add(enquiry)
    db.commit()
    db.refresh(enquiry)
    return enquiry


def get_enquiries(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    status_filter: Optional[EnquiryStatus] = None,
    class_filter: Optional[str] = None,
    search: Optional[str] = None,
) -> Tuple[List[AdmissionEnquiry], int]:
    query = db.query(AdmissionEnquiry)

    if status_filter:
        query = query.filter(AdmissionEnquiry.status == status_filter)
    if class_filter:
        query = query.filter(AdmissionEnquiry.interested_class == class_filter)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                AdmissionEnquiry.student_name.ilike(s),
                AdmissionEnquiry.enquiry_number.ilike(s),
                AdmissionEnquiry.contact_number.ilike(s),
                AdmissionEnquiry.father_name.ilike(s),
            )
        )

    total = query.count()
    items = query.order_by(AdmissionEnquiry.created_at.desc()).offset(skip).limit(limit).all()
    return items, total


def get_enquiry(db: Session, enquiry_id: int) -> Optional[AdmissionEnquiry]:
    return db.query(AdmissionEnquiry).filter(AdmissionEnquiry.id == enquiry_id).first()


def update_enquiry(db: Session, enquiry_id: int, data: EnquiryUpdate) -> AdmissionEnquiry:
    enquiry = get_enquiry(db, enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        if field == "email" and val:
            setattr(enquiry, field, str(val))
        else:
            setattr(enquiry, field, val)

    db.commit()
    db.refresh(enquiry)
    return enquiry


def convert_enquiry_to_application(db: Session, enquiry_id: int, user: User) -> AdmissionApplication:
    enquiry = get_enquiry(db, enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")

    if enquiry.status == EnquiryStatus.CONVERTED or enquiry.application:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enquiry has already been converted into an admission application",
        )

    session_year = enquiry.academic_session.split("-")[0] if "-" in enquiry.academic_session else "2025"
    app_num = generate_application_number(db, session_year)

    app = AdmissionApplication(
        application_number=app_num,
        enquiry_id=enquiry.id,
        student_name=enquiry.student_name,
        date_of_birth=enquiry.date_of_birth,
        gender=enquiry.gender,
        nationality="Indian",
        category="General",
        requested_class=enquiry.interested_class,
        academic_session=enquiry.academic_session,
        previous_school=enquiry.previous_school,
        previous_class=enquiry.previous_class,
        father_name=enquiry.father_name,
        mother_name=enquiry.mother_name,
        guardian_name=enquiry.guardian_name,
        contact_number=enquiry.contact_number,
        alternate_contact=enquiry.alternate_contact,
        email=enquiry.email,
        address=enquiry.address or "Address pending verification",
        status=ApplicationStatus.DRAFT,
    )

    db.add(app)
    enquiry.status = EnquiryStatus.CONVERTED
    db.commit()
    db.refresh(app)

    # Record history
    history = AdmissionStatusHistory(
        application_id=app.id,
        previous_status=None,
        new_status=ApplicationStatus.DRAFT.value,
        changed_by=user.username,
        reason=f"Converted from enquiry {enquiry.enquiry_number}",
    )
    db.add(history)
    db.commit()

    return app


# ── Application Management ────────────────────────────────────────────────────

def create_application(db: Session, data: ApplicationCreate, user: User) -> AdmissionApplication:
    session_year = data.academic_session.split("-")[0] if "-" in data.academic_session else "2025"
    app_num = generate_application_number(db, session_year)

    app = AdmissionApplication(
        application_number=app_num,
        enquiry_id=data.enquiry_id,
        student_name=data.student_name,
        date_of_birth=data.date_of_birth,
        gender=data.gender,
        nationality=data.nationality,
        blood_group=data.blood_group,
        category=data.category,
        requested_class=data.requested_class,
        academic_session=data.academic_session,
        previous_school=data.previous_school,
        previous_class=data.previous_class,
        father_name=data.father_name,
        father_occupation=data.father_occupation,
        mother_name=data.mother_name,
        mother_occupation=data.mother_occupation,
        guardian_name=data.guardian_name,
        contact_number=data.contact_number,
        alternate_contact=data.alternate_contact,
        email=str(data.email) if data.email else None,
        address=data.address,
        emergency_contact=data.emergency_contact,
        medical_info=data.medical_info,
        special_requirements=data.special_requirements,
        status=ApplicationStatus.DRAFT,
    )
    db.add(app)
    db.commit()
    db.refresh(app)

    history = AdmissionStatusHistory(
        application_id=app.id,
        previous_status=None,
        new_status=ApplicationStatus.DRAFT.value,
        changed_by=user.username,
        reason="Application draft created",
    )
    db.add(history)
    db.commit()
    return app


def get_applications(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    status_filter: Optional[ApplicationStatus] = None,
    class_filter: Optional[str] = None,
    search: Optional[str] = None,
) -> Tuple[List[AdmissionApplication], int]:
    query = db.query(AdmissionApplication)

    if status_filter:
        query = query.filter(AdmissionApplication.status == status_filter)
    if class_filter:
        query = query.filter(AdmissionApplication.requested_class == class_filter)
    if search:
        s = f"%{search.strip()}%"
        query = query.filter(
            or_(
                AdmissionApplication.student_name.ilike(s),
                AdmissionApplication.application_number.ilike(s),
                AdmissionApplication.contact_number.ilike(s),
                AdmissionApplication.father_name.ilike(s),
            )
        )

    total = query.count()
    items = query.order_by(AdmissionApplication.created_at.desc()).offset(skip).limit(limit).all()
    return items, total


def get_application(db: Session, app_id: int) -> Optional[AdmissionApplication]:
    return db.query(AdmissionApplication).filter(AdmissionApplication.id == app_id).first()


def update_application(db: Session, app_id: int, data: ApplicationUpdate, user: User) -> AdmissionApplication:
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    if app.status in [ApplicationStatus.APPROVED, ApplicationStatus.ADMISSION_CONFIRMED, ApplicationStatus.REJECTED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot edit application in {app.status.value} status",
        )

    update_dict = data.model_dump(exclude_unset=True)
    for field, val in update_dict.items():
        if field == "email" and val:
            setattr(app, field, str(val))
        else:
            setattr(app, field, val)

    db.commit()
    db.refresh(app)
    return app


def submit_application(db: Session, app_id: int, user: User) -> AdmissionApplication:
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    if app.status not in [ApplicationStatus.DRAFT, ApplicationStatus.CORRECTION_REQUIRED]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot submit application currently in {app.status.value} status",
        )

    prev_status = app.status.value
    app.status = ApplicationStatus.SUBMITTED
    app.submitted_at = datetime.utcnow()

    history = AdmissionStatusHistory(
        application_id=app.id,
        previous_status=prev_status,
        new_status=ApplicationStatus.SUBMITTED.value,
        changed_by=user.username,
        reason="Application officially submitted by applicant/staff",
    )
    db.add(history)
    db.commit()
    db.refresh(app)
    return app


# ── Document Management & Secure Storage ──────────────────────────────────────

def upload_document(
    db: Session,
    app_id: int,
    file: UploadFile,
    document_type: str,
    user: User,
) -> AdmissionDocument:
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    # Validate file extension
    ext = os.path.splitext(file.filename)[1].lower() if file.filename else ""
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file extension. Allowed: {', '.join(ALLOWED_EXTENSIONS)}",
        )

    # Validate content-type
    if file.content_type not in ALLOWED_MIME_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file MIME type: {file.content_type}",
        )

    # Read and check size
    file_bytes = file.file.read()
    if len(file_bytes) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of 5 MB",
        )
    if len(file_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty",
        )

    # Generate safe server-side filename (UUID + sanitized ext) to prevent path traversal
    safe_filename = f"{uuid.uuid4().hex}{ext}"
    storage_path = os.path.join(UPLOAD_DIR, safe_filename)

    with open(storage_path, "wb") as f:
        f.write(file_bytes)

    doc = AdmissionDocument(
        application_id=app.id,
        document_type=document_type,
        original_filename=file.filename or "uploaded_document",
        stored_filename=safe_filename,
        content_type=file.content_type,
        file_size=len(file_bytes),
        verification_status=DocumentVerificationStatus.PENDING,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)
    return doc


def get_document(db: Session, doc_id: int) -> Optional[AdmissionDocument]:
    return db.query(AdmissionDocument).filter(AdmissionDocument.id == doc_id).first()


def verify_document(db: Session, doc_id: int, user: User, remarks: Optional[str] = None) -> AdmissionDocument:
    doc = get_document(db, doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    doc.verification_status = DocumentVerificationStatus.VERIFIED
    doc.verified_by = user.username
    doc.verified_at = datetime.utcnow()
    doc.rejection_reason = remarks

    db.commit()
    db.refresh(doc)
    return doc


def reject_document(db: Session, doc_id: int, reason: str, user: User) -> AdmissionDocument:
    doc = get_document(db, doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    doc.verification_status = DocumentVerificationStatus.REJECTED
    doc.verified_by = user.username
    doc.verified_at = datetime.utcnow()
    doc.rejection_reason = reason

    db.commit()
    db.refresh(doc)
    return doc


# ── Review & Approval Workflow (Atomic DB Transactions) ───────────────────────

def reject_application(db: Session, app_id: int, reason: str, user: User) -> AdmissionApplication:
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    if app.status == ApplicationStatus.ADMISSION_CONFIRMED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot reject an application with confirmed admission",
        )

    prev_status = app.status.value
    app.status = ApplicationStatus.REJECTED
    app.reviewed_by = user.username
    app.reviewed_at = datetime.utcnow()
    app.approval_reason = reason

    history = AdmissionStatusHistory(
        application_id=app.id,
        previous_status=prev_status,
        new_status=ApplicationStatus.REJECTED.value,
        changed_by=user.username,
        reason=reason,
    )
    db.add(history)
    db.commit()
    db.refresh(app)
    return app


def request_correction(db: Session, app_id: int, reason: str, user: User) -> AdmissionApplication:
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    prev_status = app.status.value
    app.status = ApplicationStatus.CORRECTION_REQUIRED
    app.reviewed_by = user.username
    app.reviewed_at = datetime.utcnow()
    app.review_remarks = reason

    history = AdmissionStatusHistory(
        application_id=app.id,
        previous_status=prev_status,
        new_status=ApplicationStatus.CORRECTION_REQUIRED.value,
        changed_by=user.username,
        reason=reason,
    )
    db.add(history)
    db.commit()
    db.refresh(app)
    return app


def approve_and_confirm_admission(
    db: Session,
    app_id: int,
    approval_reason: str,
    user: User,
) -> Tuple[AdmissionApplication, Student]:
    """Atomic transaction: approves application and generates the student record."""
    app = get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")

    # 1. Prevent duplicate admission
    if app.status == ApplicationStatus.ADMISSION_CONFIRMED or app.student:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Admission has already been confirmed for this application",
        )

    # 2. Check required documents: at least 1 verified document required
    verified_docs = [d for d in app.documents if d.verification_status == DocumentVerificationStatus.VERIFIED]
    if len(verified_docs) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot approve admission: at least one verified document is required",
        )

    prev_status = app.status.value
    session_year = app.academic_session.split("-")[0] if "-" in app.academic_session else "2025"
    adm_num = generate_admission_number(db, session_year)

    try:
        # Create student record
        student = Student(
            admission_number=adm_num,
            application_id=app.id,
            full_name=app.student_name,
            date_of_birth=app.date_of_birth,
            gender=app.gender,
            nationality=app.nationality,
            blood_group=app.blood_group,
            category=app.category,
            current_class=app.requested_class,
            academic_session=app.academic_session,
            admission_date=date.today(),
            father_name=app.father_name,
            mother_name=app.mother_name,
            guardian_name=app.guardian_name,
            contact_number=app.contact_number,
            alternate_contact=app.alternate_contact,
            email=app.email,
            address=app.address,
            status=StudentStatus.ACTIVE,
        )
        db.add(student)

        # Update application state
        app.status = ApplicationStatus.ADMISSION_CONFIRMED
        app.admission_number = adm_num
        app.reviewed_by = user.username
        app.reviewed_at = datetime.utcnow()
        app.approval_reason = approval_reason

        # History log
        history = AdmissionStatusHistory(
            application_id=app.id,
            previous_status=prev_status,
            new_status=ApplicationStatus.ADMISSION_CONFIRMED.value,
            changed_by=user.username,
            reason=f"Admission approved & Student profile {adm_num} created: {approval_reason}",
        )
        db.add(history)

        db.commit()
        db.refresh(app)
        db.refresh(student)
        return app, student

    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Admission approval failed during atomic transaction: {str(e)}",
        )


# ── Admission Dashboard Summary ───────────────────────────────────────────────

def get_admission_dashboard_summary(db: Session) -> dict:
    total_enquiries = db.query(AdmissionEnquiry).count()
    new_enquiries = db.query(AdmissionEnquiry).filter(AdmissionEnquiry.status == EnquiryStatus.NEW).count()
    applications_submitted = db.query(AdmissionApplication).filter(AdmissionApplication.status == ApplicationStatus.SUBMITTED).count()
    under_review = db.query(AdmissionApplication).filter(AdmissionApplication.status == ApplicationStatus.UNDER_REVIEW).count()
    documents_pending = db.query(AdmissionApplication).filter(AdmissionApplication.status == ApplicationStatus.DOCUMENTS_PENDING).count()
    approved_applications = db.query(AdmissionApplication).filter(AdmissionApplication.status == ApplicationStatus.APPROVED).count()
    rejected_applications = db.query(AdmissionApplication).filter(AdmissionApplication.status == ApplicationStatus.REJECTED).count()
    confirmed_admissions = db.query(AdmissionApplication).filter(AdmissionApplication.status == ApplicationStatus.ADMISSION_CONFIRMED).count()

    recent_enquiries = db.query(AdmissionEnquiry).order_by(AdmissionEnquiry.created_at.desc()).limit(5).all()
    recent_applications = db.query(AdmissionApplication).order_by(AdmissionApplication.created_at.desc()).limit(5).all()

    # Class distribution query
    classes = db.query(AdmissionApplication.requested_class, func.count(AdmissionApplication.id)).group_by(AdmissionApplication.requested_class).all()
    class_dist = {cls: count for cls, count in classes}

    return {
        "total_enquiries": total_enquiries,
        "new_enquiries": new_enquiries,
        "applications_submitted": applications_submitted,
        "under_review": under_review,
        "documents_pending": documents_pending,
        "approved_applications": approved_applications,
        "rejected_applications": rejected_applications,
        "confirmed_admissions": confirmed_admissions,
        "class_distribution": class_dist,
        "recent_enquiries": recent_enquiries,
        "recent_applications": recent_applications,
    }
