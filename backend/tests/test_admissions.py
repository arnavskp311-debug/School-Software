"""Day 4 Admission & Enquiry Management tests."""

import io
import pytest
from datetime import date
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

TEST_DB_PATH = "test_school_erp.db"
TEST_DATABASE_URL = f"sqlite:///./{TEST_DB_PATH}"

test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

import app.core.database as db_module  # noqa: E402
db_module.engine = test_engine
db_module.SessionLocal = TestingSessionLocal

from app.core.database import Base, get_db  # noqa: E402
from app.main import app                    # noqa: E402
from app.permissions.roles import Role      # noqa: E402
from app.services.user_service import create_user  # noqa: E402
from app.models.student import Student      # noqa: E402


def override_get_db():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_get_db
client = TestClient(app)


@pytest.fixture(autouse=True)
def reset_db():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestingSessionLocal()
    create_user(db, "admin_user", "admin@test.local", "Admin User", "Pass@12345", Role.ADMIN)
    create_user(db, "principal_user", "principal@test.local", "Principal User", "Pass@12345", Role.PRINCIPAL)
    create_user(db, "teacher_user", "teacher@test.local", "Teacher User", "Pass@12345", Role.TEACHER)
    db.close()
    yield


def _login(username: str, password: str = "Pass@12345") -> str:
    r = client.post("/api/auth/login", data={"username": username, "password": password})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def _auth(token: str):
    return {"Authorization": f"Bearer {token}"}


# ── Test 1: Create Enquiry ────────────────────────────────────────────────────
def test_create_enquiry():
    token = _login("admin_user")
    payload = {
        "student_name": "Aarav Sharma",
        "date_of_birth": "2018-05-14",
        "gender": "Male",
        "interested_class": "Class 1-A",
        "academic_session": "2025-26",
        "contact_number": "9876543210",
        "father_name": "Rajesh Sharma",
        "email": "rajesh@example.com",
        "address": "Dayanand Vihar, Delhi",
        "enquiry_source": "Walk-in",
    }
    r = client.post("/api/admissions/enquiries", json=payload, headers=_auth(token))
    assert r.status_code == 201
    data = r.json()
    assert data["student_name"] == "Aarav Sharma"
    assert data["enquiry_number"].startswith("ENQ-2025-")
    assert data["status"] == "NEW"


# ── Test 2: Retrieve Enquiry ──────────────────────────────────────────────────
def test_retrieve_enquiry():
    token = _login("admin_user")
    payload = {
        "student_name": "Priya Nair",
        "date_of_birth": "2019-03-20",
        "gender": "Female",
        "interested_class": "Pre-Primary",
        "contact_number": "9811223344",
    }
    res = client.post("/api/admissions/enquiries", json=payload, headers=_auth(token))
    enquiry_id = res.json()["id"]

    r = client.get(f"/api/admissions/enquiries/{enquiry_id}", headers=_auth(token))
    assert r.status_code == 200
    assert r.json()["student_name"] == "Priya Nair"


# ── Test 3: Update Enquiry ────────────────────────────────────────────────────
def test_update_enquiry():
    token = _login("admin_user")
    res = client.post("/api/admissions/enquiries", json={
        "student_name": "Rohan Verma",
        "date_of_birth": "2017-08-10",
        "gender": "Male",
        "interested_class": "Class 2",
        "contact_number": "9876500000",
    }, headers=_auth(token))
    enquiry_id = res.json()["id"]

    r = client.put(f"/api/admissions/enquiries/{enquiry_id}", json={
        "remarks": "Parent requested morning shift call back",
        "assigned_to": "Admission Counselor 1",
    }, headers=_auth(token))
    assert r.status_code == 200
    assert r.json()["remarks"] == "Parent requested morning shift call back"


# ── Test 4: Search and Filter Enquiries ────────────────────────────────────────
def test_search_and_filter_enquiries():
    token = _login("admin_user")
    client.post("/api/admissions/enquiries", json={
        "student_name": "Devansh Gupta",
        "date_of_birth": "2018-01-01",
        "gender": "Male",
        "interested_class": "Class 5",
        "contact_number": "9112233445",
    }, headers=_auth(token))

    r = client.get("/api/admissions/enquiries?search=Devansh", headers=_auth(token))
    assert r.status_code == 200
    assert len(r.json()) >= 1
    assert any("Devansh" in item["student_name"] for item in r.json())


# ── Test 5: Convert Enquiry to Application ────────────────────────────────────
def test_convert_enquiry_to_application():
    token = _login("admin_user")
    res = client.post("/api/admissions/enquiries", json={
        "student_name": "Ananya Sen",
        "date_of_birth": "2018-07-22",
        "gender": "Female",
        "interested_class": "Class 1",
        "contact_number": "9988776655",
        "address": "Preet Vihar, Delhi",
    }, headers=_auth(token))
    enquiry_id = res.json()["id"]

    r = client.post(f"/api/admissions/enquiries/{enquiry_id}/convert", headers=_auth(token))
    assert r.status_code == 200
    app_data = r.json()
    assert app_data["student_name"] == "Ananya Sen"
    assert app_data["application_number"].startswith("APP-2025-")
    assert app_data["status"] == "DRAFT"

    # Cannot convert twice
    r2 = client.post(f"/api/admissions/enquiries/{enquiry_id}/convert", headers=_auth(token))
    assert r2.status_code == 400


# ── Test 6: Submit Application ────────────────────────────────────────────────
def test_submit_application():
    token = _login("admin_user")
    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Kabir Das",
        "date_of_birth": "2017-02-14",
        "gender": "Male",
        "requested_class": "Class 3",
        "contact_number": "9876543210",
        "address": "Karkardooma, Delhi",
    }, headers=_auth(token))
    app_id = app_res.json()["id"]

    r = client.post(f"/api/admissions/applications/{app_id}/submit", headers=_auth(token))
    assert r.status_code == 200
    assert r.json()["status"] == "SUBMITTED"


# ── Test 7: Upload Valid Document ─────────────────────────────────────────────
def test_upload_valid_document():
    token = _login("admin_user")
    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Ishaan Roy",
        "date_of_birth": "2018-11-05",
        "gender": "Male",
        "requested_class": "Class 1",
        "contact_number": "9876543210",
        "address": "Surajmal Vihar, Delhi",
    }, headers=_auth(token))
    app_id = app_res.json()["id"]

    file_content = b"%PDF-1.4 test document content"
    files = {"file": ("birth_certificate.pdf", io.BytesIO(file_content), "application/pdf")}
    data = {"document_type": "Birth Certificate"}

    r = client.post(f"/api/admissions/applications/{app_id}/documents", data=data, files=files, headers=_auth(token))
    assert r.status_code == 201
    doc_data = r.json()
    assert doc_data["document_type"] == "Birth Certificate"
    assert doc_data["verification_status"] == "PENDING"


# ── Test 8: Reject Invalid File Type ──────────────────────────────────────────
def test_reject_invalid_file():
    token = _login("admin_user")
    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Meera Joshi",
        "date_of_birth": "2018-10-10",
        "gender": "Female",
        "requested_class": "Class 1",
        "contact_number": "9876543210",
        "address": "Vivek Vihar, Delhi",
    }, headers=_auth(token))
    app_id = app_res.json()["id"]

    file_content = b"malicious executable or script"
    files = {"file": ("script.exe", io.BytesIO(file_content), "application/x-msdownload")}
    data = {"document_type": "Photograph"}

    r = client.post(f"/api/admissions/applications/{app_id}/documents", data=data, files=files, headers=_auth(token))
    assert r.status_code == 400


# ── Test 9: Verify Document ───────────────────────────────────────────────────
def test_verify_document():
    token = _login("admin_user")
    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Tanvi Rao",
        "date_of_birth": "2018-04-12",
        "gender": "Female",
        "requested_class": "Class 1",
        "contact_number": "9876543210",
        "address": "Anand Vihar, Delhi",
    }, headers=_auth(token))
    app_id = app_res.json()["id"]

    files = {"file": ("photo.jpg", io.BytesIO(b"\xff\xd8\xff photo"), "image/jpeg")}
    doc_res = client.post(f"/api/admissions/applications/{app_id}/documents", data={"document_type": "Photograph"}, files=files, headers=_auth(token))
    doc_id = doc_res.json()["id"]

    r = client.post(f"/api/admissions/documents/{doc_id}/verify", json={"remarks": "Photo verified clear"}, headers=_auth(token))
    assert r.status_code == 200
    assert r.json()["verification_status"] == "VERIFIED"


# ── Test 10: Reject Application ───────────────────────────────────────────────
def test_reject_application():
    admin_token = _login("admin_user")
    principal_token = _login("principal_user")

    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Karan Malhotra",
        "date_of_birth": "2016-09-01",
        "gender": "Male",
        "requested_class": "Class 4",
        "contact_number": "9876543210",
        "address": "Laxmi Nagar, Delhi",
    }, headers=_auth(admin_token))
    assert app_res.status_code == 201, app_res.text
    app_id = app_res.json()["id"]

    r = client.post(f"/api/admissions/applications/{app_id}/reject", json={"reason": "Seats exhausted in Class 4"}, headers=_auth(principal_token))
    assert r.status_code == 200
    assert r.json()["status"] == "REJECTED"


# ── Test 11: Approve Valid Application with Verified Document ─────────────────
def test_approve_valid_application():
    admin_token = _login("admin_user")
    principal_token = _login("principal_user")

    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Siddharth Jain",
        "date_of_birth": "2018-12-01",
        "gender": "Male",
        "requested_class": "Class 1",
        "contact_number": "9876543210",
        "address": "Mayur Vihar, Delhi",
    }, headers=_auth(admin_token))
    assert app_res.status_code == 201, app_res.text
    app_id = app_res.json()["id"]

    # Upload and verify document
    files = {"file": ("birth.pdf", io.BytesIO(b"%PDF-1.4 sample"), "application/pdf")}
    doc_res = client.post(f"/api/admissions/applications/{app_id}/documents", data={"document_type": "Birth Certificate"}, files=files, headers=_auth(admin_token))
    assert doc_res.status_code == 201, doc_res.text
    doc_id = doc_res.json()["id"]
    client.post(f"/api/admissions/documents/{doc_id}/verify", json={}, headers=_auth(principal_token))

    # Approve
    r = client.post(f"/api/admissions/applications/{app_id}/approve", json={"approval_reason": "All documents verified"}, headers=_auth(principal_token))
    assert r.status_code == 200
    data = r.json()
    assert data["status"] == "success"
    assert data["admission_number"].startswith("ADM-2025-")


# ── Test 12: Prevent Approval When Required Documents Missing ─────────────────
def test_prevent_approval_without_verified_documents():
    admin_token = _login("admin_user")
    principal_token = _login("principal_user")

    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Navya Shah",
        "date_of_birth": "2018-06-15",
        "gender": "Female",
        "requested_class": "Class 1",
        "contact_number": "9876543210",
        "address": "Krishna Nagar, Delhi",
    }, headers=_auth(admin_token))
    assert app_res.status_code == 201, app_res.text
    app_id = app_res.json()["id"]

    # Try approve without any verified document
    r = client.post(f"/api/admissions/applications/{app_id}/approve", json={}, headers=_auth(principal_token))
    assert r.status_code == 400
    assert "at least one verified document is required" in r.json()["detail"]


# ── Test 13: Prevent Duplicate Admission ──────────────────────────────────────
def test_prevent_duplicate_admission():
    admin_token = _login("admin_user")
    principal_token = _login("principal_user")

    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Varun Seth",
        "date_of_birth": "2018-02-11",
        "gender": "Male",
        "requested_class": "Class 1",
        "contact_number": "9876543210",
        "address": "Patparganj, Delhi",
    }, headers=_auth(admin_token))
    assert app_res.status_code == 201, app_res.text
    app_id = app_res.json()["id"]

    files = {"file": ("cert.pdf", io.BytesIO(b"%PDF-1.4 sample"), "application/pdf")}
    doc_res = client.post(f"/api/admissions/applications/{app_id}/documents", data={"document_type": "Birth Certificate"}, files=files, headers=_auth(admin_token))
    doc_id = doc_res.json()["id"]
    client.post(f"/api/admissions/documents/{doc_id}/verify", json={}, headers=_auth(principal_token))

    # First approval succeeds
    r1 = client.post(f"/api/admissions/applications/{app_id}/approve", json={}, headers=_auth(principal_token))
    assert r1.status_code == 200

    # Second approval fails
    r2 = client.post(f"/api/admissions/applications/{app_id}/approve", json={}, headers=_auth(principal_token))
    assert r2.status_code == 400
    assert "already been confirmed" in r2.json()["detail"]


# ── Test 14: Verify Student Record Creation ───────────────────────────────────
def test_verify_student_record_creation():
    admin_token = _login("admin_user")
    principal_token = _login("principal_user")

    app_res = client.post("/api/admissions/applications", json={
        "student_name": "Diya Kapoor",
        "date_of_birth": "2018-09-09",
        "gender": "Female",
        "requested_class": "Class 2",
        "contact_number": "9812345678",
        "address": "Geeta Colony, Delhi",
    }, headers=_auth(admin_token))
    assert app_res.status_code == 201, app_res.text
    app_id = app_res.json()["id"]

    files = {"file": ("doc.pdf", io.BytesIO(b"%PDF-1.4 sample"), "application/pdf")}
    doc_res = client.post(f"/api/admissions/applications/{app_id}/documents", data={"document_type": "Birth Certificate"}, files=files, headers=_auth(admin_token))
    doc_id = doc_res.json()["id"]
    client.post(f"/api/admissions/documents/{doc_id}/verify", json={}, headers=_auth(principal_token))

    r = client.post(f"/api/admissions/applications/{app_id}/approve", json={}, headers=_auth(principal_token))
    assert r.status_code == 200
    adm_num = r.json()["admission_number"]

    # Verify student exists in DB
    db = TestingSessionLocal()
    student = db.query(Student).filter(Student.admission_number == adm_num).first()
    assert student is not None
    assert student.full_name == "Diya Kapoor"
    assert student.current_class == "Class 2"
    assert student.status == "ACTIVE"
    db.close()


# ── Test 15: Security - Unauthorized User Receives 401 ────────────────────────
def test_unauthorized_user_receives_401():
    r = client.get("/api/admissions/enquiries")
    assert r.status_code == 401


# ── Test 16: Security - User Without Permission Receives 403 ──────────────────
def test_user_without_permission_receives_403():
    token = _login("teacher_user")
    # Teacher does not have admissions.view or admissions.create
    r = client.get("/api/admissions/enquiries", headers=_auth(token))
    assert r.status_code == 403

    r2 = client.post("/api/admissions/applications/1/approve", json={}, headers=_auth(token))
    assert r2.status_code == 403


# ── Test 17: Admission Dashboard Summary ──────────────────────────────────────
def test_admission_dashboard_summary():
    token = _login("admin_user")
    r = client.get("/api/admissions/dashboard/summary", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert "total_enquiries" in data
    assert "applications_submitted" in data
    assert "confirmed_admissions" in data
