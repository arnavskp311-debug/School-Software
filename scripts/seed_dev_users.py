"""Development-only seed script.

Creates demo user accounts for local testing.
NEVER run on production. NEVER use real student data.

Usage (from backend/ with venv active):
  python ../scripts/seed_dev_users.py

Credentials are intentionally NOT embedded in source.
They are read from environment variables or the defaults below (dev only).
"""

import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from app.core.database import SessionLocal, init_db
from app.models.user import User
from app.permissions.roles import Role
from app.services.user_service import create_user, get_user_by_username

DEV_USERS = [
    {
        "username": "superadmin",
        "email": "superadmin@srdav.local",
        "full_name": "Super Administrator",
        "password": os.environ.get("SEED_SUPERADMIN_PASS", "Admin@12345"),
        "role": Role.SUPER_ADMIN,
    },
    {
        "username": "principal",
        "email": "principal@srdav.local",
        "full_name": "Dr. Meena Sharma (Principal)",
        "password": os.environ.get("SEED_PRINCIPAL_PASS", "Principal@12345"),
        "role": Role.PRINCIPAL,
    },
    {
        "username": "admin",
        "email": "admin@srdav.local",
        "full_name": "Rahul Verma (Admin)",
        "password": os.environ.get("SEED_ADMIN_PASS", "Admin@12345"),
        "role": Role.ADMIN,
    },
    {
        "username": "teacher",
        "email": "teacher@srdav.local",
        "full_name": "Priya Singh (Teacher)",
        "password": os.environ.get("SEED_TEACHER_PASS", "Teacher@12345"),
        "role": Role.TEACHER,
    },
    {
        "username": "accountant",
        "email": "accountant@srdav.local",
        "full_name": "Suresh Gupta (Accountant)",
        "password": os.environ.get("SEED_ACCOUNTANT_PASS", "Account@12345"),
        "role": Role.ACCOUNTANT,
    },
    {
        "username": "librarian",
        "email": "librarian@srdav.local",
        "full_name": "Anita Rao (Librarian)",
        "password": os.environ.get("SEED_LIBRARIAN_PASS", "Library@12345"),
        "role": Role.LIBRARIAN,
    },
]


def seed():
    init_db()
    db = SessionLocal()
    created = []
    skipped = []
    try:
        for u in DEV_USERS:
            if get_user_by_username(db, u["username"]):
                skipped.append(u["username"])
                continue
            create_user(
                db=db,
                username=u["username"],
                email=u["email"],
                full_name=u["full_name"],
                plain_password=u["password"],
                role=u["role"],
            )
            created.append(u["username"])
    finally:
        db.close()

    print(f"✅  Created: {created}")
    print(f"ℹ️   Skipped (already exist): {skipped}")
    print()
    print("⚠️  DEV CREDENTIALS — NEVER USE IN PRODUCTION:")
    for u in DEV_USERS:
        if u["username"] in created:
            print(f"   {u['username']:15} / {u['password']}")


if __name__ == "__main__":
    seed()
