"""Seed the database with fictional demo data for local development.

Run from the backend directory with the venv active:
    python ../scripts/seed_demo.py
"""

import sys
import os

# Allow running from the scripts/ directory
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.core.database import SessionLocal, init_db
from app.models.school import School, AcademicSession


def seed():
    init_db()
    db = SessionLocal()

    try:
        if db.query(School).count() == 0:
            school = School(
                name="Shaheed Rajpal DAV Public School",
                address="Dayanand Vihar, Delhi – 110092",
                phone="011-XXXXXXXX",
                email="info@srdavschool.edu.in",
            )
            db.add(school)
            db.flush()

            session = AcademicSession(
                school_id=school.id,
                name="2026-27",
                start_date="2026-04-01",
                end_date="2027-03-31",
                is_current=True,
            )
            db.add(session)
            db.commit()
            print("✅  Demo school and academic session seeded.")
        else:
            print("ℹ️   School already exists – skipping seed.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
