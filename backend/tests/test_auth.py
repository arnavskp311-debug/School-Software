"""Day 2 auth tests — file-based test SQLite."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# ── Set up test DB BEFORE app imports ─────────────────────────────────────────
TEST_DB_PATH = "test_school_erp.db"
TEST_DATABASE_URL = f"sqlite:///./{TEST_DB_PATH}"

test_engine = create_engine(TEST_DATABASE_URL, connect_args={"check_same_thread": False})
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)

# Patch the database module to use the test engine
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
    create_user(db, "testadmin",   "testadmin@test.local",   "Test Admin",    "TestPass@123", Role.SUPER_ADMIN)
    create_user(db, "inactive",    "inactive@test.local",    "Inactive User", "TestPass@123", Role.TEACHER, is_active=False)
    create_user(db, "testteacher", "testteacher@test.local", "Test Teacher",  "TestPass@123", Role.TEACHER)
    db.close()
    yield
    # Drop tables (Windows file locks prevent os.remove while engine is open)


def _login(username: str = "testadmin", password: str = "TestPass@123") -> str:
    r = client.post("/api/auth/login", data={"username": username, "password": password})
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


def _auth(token: str):
    return {"Authorization": f"Bearer {token}"}


# ── T1: Login valid ───────────────────────────────────────────────────────────
def test_login_valid():
    r = client.post("/api/auth/login", data={"username": "testadmin", "password": "TestPass@123"})
    assert r.status_code == 200
    data = r.json()
    assert "access_token" in data
    assert data["token_type"] == "bearer"
    assert data["expires_in"] > 0


# ── T2: Login invalid credentials ────────────────────────────────────────────
def test_login_invalid_password():
    r = client.post("/api/auth/login", data={"username": "testadmin", "password": "wrongpassword"})
    assert r.status_code == 401
    assert "Incorrect" in r.json()["detail"]


def test_login_invalid_username():
    r = client.post("/api/auth/login", data={"username": "nonexistent", "password": "anything"})
    assert r.status_code == 401


# ── T3: Get current user ──────────────────────────────────────────────────────
def test_me_authenticated():
    token = _login()
    r = client.get("/api/auth/me", headers=_auth(token))
    assert r.status_code == 200
    data = r.json()
    assert data["username"] == "testadmin"
    assert data["role"] == "SUPER_ADMIN"
    assert isinstance(data["permissions"], list)
    assert len(data["permissions"]) > 0


# ── T4: Unauthorized request ──────────────────────────────────────────────────
def test_me_unauthenticated():
    r = client.get("/api/auth/me")
    assert r.status_code == 401


# ── T5: Authorized request ────────────────────────────────────────────────────
def test_list_users_as_admin():
    token = _login()
    r = client.get("/api/users/", headers=_auth(token))
    assert r.status_code == 200
    assert isinstance(r.json(), list)


# ── T6: Permission denial ────────────────────────────────────────────────────
def test_list_users_as_teacher_denied():
    token = _login("testteacher", "TestPass@123")
    r = client.get("/api/users/", headers=_auth(token))
    assert r.status_code == 403


# ── T7: Inactive user rejection ──────────────────────────────────────────────
def test_inactive_user_cannot_login():
    r = client.post("/api/auth/login", data={"username": "inactive", "password": "TestPass@123"})
    assert r.status_code == 403
    assert "deactivated" in r.json()["detail"].lower()


# ── T8: Logout ────────────────────────────────────────────────────────────────
def test_logout():
    token = _login()
    r = client.post("/api/auth/logout", headers=_auth(token))
    assert r.status_code == 204


# ── T9: JSON login endpoint ───────────────────────────────────────────────────
def test_json_login():
    r = client.post("/api/auth/login/json", json={"username": "testadmin", "password": "TestPass@123"})
    assert r.status_code == 200
    assert "access_token" in r.json()


# ── T10: Health ──────────────────────────────────────────────────────────────
def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] in ("ok", "degraded")
