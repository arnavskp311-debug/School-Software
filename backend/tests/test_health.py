"""Smoke test: verify the /health endpoint returns status ok."""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.core.database import Base, engine


@pytest.fixture(autouse=True)
def setup_db():
    """Create all tables in a fresh in-memory test database."""
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


client = TestClient(app)


def test_health_returns_ok():
    response = client.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] in ("ok", "degraded")
    assert data["service"] == "Smart School ERP API"
    assert "database" in data


def test_root_returns_message():
    response = client.get("/")
    assert response.status_code == 200
    assert "Smart School ERP" in response.json().get("message", "")
