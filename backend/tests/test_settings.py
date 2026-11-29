"""Tests for School Settings and Academic Sessions API."""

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

    # Create admin user
    db = TestingSessionLocal()
    create_user(db, "settingsadmin", "admin@settings.test", "Settings Admin", "Admin@12345", Role.ADMIN)
    db.close()

    yield


@pytest.fixture
def admin_token():
    res = client.post(
        "/api/auth/login",
        data={"username": "settingsadmin", "password": "Admin@12345"},
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def test_get_school_settings(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    res = client.get("/api/settings/school", headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert "name" in data
    assert "current_session" in data
    assert len(data["available_sessions"]) >= 1


def test_update_school_settings(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    payload = {
        "name": "Shaheed Rajpal DAV Senior Secondary School",
        "code": "DL-004-SR",
        "logo_text": "SRD",
        "current_session": "2026-27",
    }
    res = client.put("/api/settings/school", json=payload, headers=headers)
    assert res.status_code == 200
    data = res.json()
    assert data["name"] == "Shaheed Rajpal DAV Senior Secondary School"
    assert data["code"] == "DL-004-SR"
    assert data["logo_text"] == "SRD"
    assert data["current_session"] == "2026-27"


def test_create_and_switch_session(admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    # Create new session
    res = client.post(
        "/api/settings/sessions",
        json={"name": "2027-28", "start_date": "2027-04-01", "end_date": "2028-03-31", "is_current": True},
        headers=headers,
    )
    assert res.status_code == 200
    session_data = res.json()
    assert session_data["name"] == "2027-28"

    # Verify school settings reflects new current session
    res2 = client.get("/api/settings/school", headers=headers)
    assert res2.status_code == 200
    assert res2.json()["current_session"] == "2027-28"
