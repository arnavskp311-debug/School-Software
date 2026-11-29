"""Student Admission & Enquiry Management API Endpoints — Day 4."""

import os
from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Path, UploadFile, File, Form, HTTPException, status
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_active_user, require_permission
from app.models.user import User
from app.models.admission import EnquiryStatus, ApplicationStatus
from app.permissions.roles import Permission
from app.schemas.admission import (
    EnquiryCreate,
    EnquiryUpdate,
    EnquiryOut,
    ApplicationCreate,
    ApplicationUpdate,
    ApplicationOut,
    DocumentOut,
    DocumentVerifyRequest,
    DocumentRejectRequest,
    ApplicationReviewAction,
    ApplicationApproveAction,
    StudentOut,
    AdmissionDashboardSummary,
)
from app.services import admission_service

router = APIRouter(prefix="/api/admissions", tags=["Admissions"])


# ── Dashboard Summary ─────────────────────────────────────────────────────────

@router.get("/dashboard/summary", response_model=AdmissionDashboardSummary)
def get_admission_summary(
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VIEW)),
    db: Session = Depends(get_db),
):
    """Retrieve aggregate admission KPIs, funnel statistics, and recent activity."""
    return admission_service.get_admission_dashboard_summary(db)


# ── Enquiries ─────────────────────────────────────────────────────────────────

@router.get("/enquiries", response_model=List[EnquiryOut])
def list_enquiries(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status: Optional[EnquiryStatus] = None,
    interested_class: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VIEW)),
    db: Session = Depends(get_db),
):
    """List student admission enquiries with filtering and search."""
    items, _ = admission_service.get_enquiries(
        db, skip=skip, limit=limit, status_filter=status, class_filter=interested_class, search=search
    )
    return items


@router.post("/enquiries", response_model=EnquiryOut, status_code=status.HTTP_201_CREATED)
def create_enquiry(
    data: EnquiryCreate,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_CREATE)),
    db: Session = Depends(get_db),
):
    """Register a new student admission enquiry (walk-in, phone, or online)."""
    return admission_service.create_enquiry(db, data)


@router.get("/enquiries/{enquiry_id}", response_model=EnquiryOut)
def get_enquiry(
    enquiry_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VIEW)),
    db: Session = Depends(get_db),
):
    """Retrieve full details of a specific enquiry."""
    enquiry = admission_service.get_enquiry(db, enquiry_id)
    if not enquiry:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Enquiry not found")
    return enquiry


@router.put("/enquiries/{enquiry_id}", response_model=EnquiryOut)
def update_enquiry(
    enquiry_id: int = Path(..., ge=1),
    data: EnquiryUpdate = ...,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_UPDATE)),
    db: Session = Depends(get_db),
):
    """Update enquiry details, follow-up dates, or staff assignments."""
    return admission_service.update_enquiry(db, enquiry_id, data)


@router.post("/enquiries/{enquiry_id}/convert", response_model=ApplicationOut)
def convert_enquiry(
    enquiry_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_CREATE)),
    db: Session = Depends(get_db),
):
    """Convert an existing enquiry into an official admission application draft."""
    return admission_service.convert_enquiry_to_application(db, enquiry_id, current_user)


# ── Applications ──────────────────────────────────────────────────────────────

@router.get("/applications", response_model=List[ApplicationOut])
def list_applications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status: Optional[ApplicationStatus] = None,
    requested_class: Optional[str] = None,
    search: Optional[str] = None,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VIEW)),
    db: Session = Depends(get_db),
):
    """List admission applications with status and class filters."""
    items, _ = admission_service.get_applications(
        db, skip=skip, limit=limit, status_filter=status, class_filter=requested_class, search=search
    )
    return items


@router.post("/applications", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def create_application(
    data: ApplicationCreate,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_CREATE)),
    db: Session = Depends(get_db),
):
    """Create a new admission application draft."""
    return admission_service.create_application(db, data, current_user)


@router.get("/applications/{app_id}", response_model=ApplicationOut)
def get_application(
    app_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VIEW)),
    db: Session = Depends(get_db),
):
    """Retrieve full details of an application including uploaded documents."""
    app = admission_service.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return app


@router.put("/applications/{app_id}", response_model=ApplicationOut)
def update_application(
    app_id: int = Path(..., ge=1),
    data: ApplicationUpdate = ...,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_UPDATE)),
    db: Session = Depends(get_db),
):
    """Update draft application fields prior to final submission."""
    return admission_service.update_application(db, app_id, data, current_user)


@router.post("/applications/{app_id}/submit", response_model=ApplicationOut)
def submit_application(
    app_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_SUBMIT)),
    db: Session = Depends(get_db),
):
    """Formally submit an application for review by school leadership."""
    return admission_service.submit_application(db, app_id, current_user)


# ── Document Management ───────────────────────────────────────────────────────

@router.post("/applications/{app_id}/documents", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def upload_application_document(
    app_id: int = Path(..., ge=1),
    document_type: str = Form(...),
    file: UploadFile = File(...),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_CREATE)),
    db: Session = Depends(get_db),
):
    """Upload a student/parent verification document (PDF, PNG, JPG)."""
    return admission_service.upload_document(db, app_id, file, document_type, current_user)


@router.get("/applications/{app_id}/documents", response_model=List[DocumentOut])
def list_application_documents(
    app_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VIEW)),
    db: Session = Depends(get_db),
):
    """List all documents attached to an application."""
    app = admission_service.get_application(db, app_id)
    if not app:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Application not found")
    return app.documents


@router.get("/documents/{doc_id}/download")
def download_document(
    doc_id: int = Path(..., ge=1),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_DOWNLOAD_DOCS)),
    db: Session = Depends(get_db),
):
    """Secure document download endpoint. Requires download_documents permission."""
    doc = admission_service.get_document(db, doc_id)
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    file_path = os.path.join(admission_service.UPLOAD_DIR, doc.stored_filename)
    if not os.path.exists(file_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document file missing from server storage")

    return FileResponse(
        path=file_path,
        media_type=doc.content_type,
        filename=doc.original_filename,
    )


@router.post("/documents/{doc_id}/verify", response_model=DocumentOut)
def verify_document(
    doc_id: int = Path(..., ge=1),
    data: DocumentVerifyRequest = DocumentVerifyRequest(),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VERIFY_DOCS)),
    db: Session = Depends(get_db),
):
    """Mark an uploaded document as verified."""
    return admission_service.verify_document(db, doc_id, current_user, remarks=data.remarks)


@router.post("/documents/{doc_id}/reject", response_model=DocumentOut)
def reject_document(
    doc_id: int = Path(..., ge=1),
    data: DocumentRejectRequest = ...,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_VERIFY_DOCS)),
    db: Session = Depends(get_db),
):
    """Reject an uploaded document with mandatory reason."""
    return admission_service.reject_document(db, doc_id, data.rejection_reason, current_user)


# ── Review & Approval Workflow ────────────────────────────────────────────────

@router.post("/applications/{app_id}/approve")
def approve_admission(
    app_id: int = Path(..., ge=1),
    data: ApplicationApproveAction = ApplicationApproveAction(),
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_APPROVE)),
    db: Session = Depends(get_db),
):
    """Approve application and create Student record in an atomic transaction."""
    app, student = admission_service.approve_and_confirm_admission(
        db, app_id, data.approval_reason or "Approved", current_user
    )
    return {
        "status": "success",
        "message": f"Admission confirmed. Student record created with Admission No: {student.admission_number}",
        "admission_number": student.admission_number,
        "student_id": student.id,
        "application_id": app.id,
    }


@router.post("/applications/{app_id}/reject", response_model=ApplicationOut)
def reject_application(
    app_id: int = Path(..., ge=1),
    data: ApplicationReviewAction = ...,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_REJECT)),
    db: Session = Depends(get_db),
):
    """Reject admission application with mandatory reason."""
    return admission_service.reject_application(db, app_id, data.reason, current_user)


@router.post("/applications/{app_id}/request-correction", response_model=ApplicationOut)
def request_application_correction(
    app_id: int = Path(..., ge=1),
    data: ApplicationReviewAction = ...,
    current_user: User = Depends(require_permission(Permission.ADMISSIONS_REVIEW)),
    db: Session = Depends(get_db),
):
    """Request applicant or administrative staff to correct application details."""
    return admission_service.request_correction(db, app_id, data.reason, current_user)
