"""Day 3 Dashboard & Analytics tests."""

import pytest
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
    create_user(db, "accountant_user", "accountant@test.local", "Accountant User", "Pass@12345", Role.ACCOUNTANT)
    db.close()
    yield


def _login(username: str, password: str = "Pass@12345") -> str:
    r = client.post("/api/auth/login", data={"username": username, "password": password})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def _auth(token: str):
    return {"Authorization": f"Bearer {token}"}


def test_dashboard_unauthenticated_returns_401():
    """Unauthenticated access to dashboard summary must return 401."""
    r = client.get("/api/dashboard/summary")
    assert r.status_code == 401


def test_admin_dashboard_summary():
    """Admin receives permitted summary with school overview KPIs."""
    token = _login("admin_user")
    r = client.get("/api/dashboard/summary", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert data["role"] == "ADMIN"
    assert len(data["kpis"]) >= 4
    kpi_ids = [k["id"] for k in data["kpis"]]
    assert "kpi-students" in kpi_ids
    assert "kpi-attendance" in kpi_ids


def test_principal_dashboard_summary():
    """Principal receives academic leadership summary."""
    token = _login("principal_user")
    r = client.get("/api/dashboard/summary", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert data["role"] == "PRINCIPAL"
    kpi_ids = [k["id"] for k in data["kpis"]]
    assert "kpi-staff-att" in kpi_ids
    assert "kpi-admissions" in kpi_ids


def test_teacher_dashboard_summary():
    """Teacher receives class & timetable specific KPIs."""
    token = _login("teacher_user")
    r = client.get("/api/dashboard/summary", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert data["role"] == "TEACHER"
    kpi_ids = [k["id"] for k in data["kpis"]]
    assert "kpi-teacher-classes" in kpi_ids
    assert "kpi-teacher-pending-att" in kpi_ids


def test_accountant_dashboard_summary():
    """Accountant receives fee collection & ledger specific KPIs."""
    token = _login("accountant_user")
    r = client.get("/api/dashboard/summary", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert data["role"] == "ACCOUNTANT"
    kpi_ids = [k["id"] for k in data["kpis"]]
    assert "kpi-today-fee" in kpi_ids
    assert "kpi-monthly-fee" in kpi_ids


def test_teacher_cannot_access_fees_returns_403():
    """Teacher does NOT have fees.view permission, so GET /api/dashboard/fees must return 403."""
    token = _login("teacher_user")
    r = client.get("/api/dashboard/fees", headers=_auth(token))
    assert r.status_code == 403
    assert "detail" in r.json()


def test_accountant_can_access_fees_returns_200():
    """Accountant has fees.view permission, so GET /api/dashboard/fees must return 200."""
    token = _login("accountant_user")
    r = client.get("/api/dashboard/fees", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert "collected_amount" in data
    assert "total_demand" in data
    assert data["collected_pct"] == 78.0


def test_teacher_can_access_attendance_returns_200():
    """Teacher has attendance.view permission, so GET /api/dashboard/attendance returns 200."""
    token = _login("teacher_user")
    r = client.get("/api/dashboard/attendance", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert len(data["points"]) > 0
    assert "average_present" in data


def test_recent_activities_returns_200():
    """Activities timeline returns list of recent audit items."""
    token = _login("admin_user")
    r = client.get("/api/dashboard/activities", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) > 0
    assert "actor" in data[0]


def test_notifications_returns_200():
    """Notifications endpoint returns user notifications."""
    token = _login("admin_user")
    r = client.get("/api/dashboard/notifications", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert isinstance(data, list)
    assert len(data) >= 1


def test_global_search_validation():
    """Global search rejects queries under 2 characters (422 validation error)."""
    token = _login("admin_user")
    r = client.get("/api/dashboard/search?q=a", headers=_auth(token))
    assert r.status_code == 422


def test_global_search_results():
    """Global search finds matching modules and records."""
    token = _login("admin_user")
    r = client.get("/api/dashboard/search?q=attend", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert data["count"] > 0
    assert any("Attendance" in item["title"] for item in data["results"])
