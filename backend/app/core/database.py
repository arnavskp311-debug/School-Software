"""SQLAlchemy database engine, session factory, and Base model."""

from sqlalchemy import create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import settings

# SQLite-specific: enable WAL mode and foreign-key enforcement per connection
connect_args = {}
if settings.database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    settings.database_url,
    connect_args=connect_args,
    echo=settings.is_development,  # SQL logging in dev only
)

# Enable SQLite foreign-key constraints (OFF by default in SQLite)
if settings.database_url.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def _set_sqlite_pragma(dbapi_conn, _connection_record):
        cursor = dbapi_conn.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.execute("PRAGMA journal_mode=WAL")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """All ORM models inherit from this Base."""
    pass


def get_db():
    """FastAPI dependency: yields a database session and closes it after use."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _migrate_sqlite_schema() -> None:
    """Ensure newly added columns exist in SQLite without requiring manual migrations."""
    if not settings.database_url.startswith("sqlite"):
        return
    with engine.connect() as conn:
        with conn.begin():
            cursor = conn.connection.cursor()
            cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='schools'")
            if cursor.fetchone():
                cursor.execute("PRAGMA table_info(schools)")
                existing_cols = {row[1] for row in cursor.fetchall()}
                col_defs = {
                    "code": "VARCHAR(50) DEFAULT 'DL-004'",
                    "logo_text": "VARCHAR(10) DEFAULT 'SR'",
                    "logo_url": "VARCHAR(500) NULL",
                    "affiliation": "VARCHAR(100) DEFAULT 'CBSE Affiliated'",
                }
                for col, col_type in col_defs.items():
                    if col not in existing_cols:
                        cursor.execute(f"ALTER TABLE schools ADD COLUMN {col} {col_type}")


def init_db() -> None:
    """Create all tables that have not been created yet.

    In production, use Alembic migrations instead of calling this directly.
    """
    # Import all models so SQLAlchemy knows about them before create_all
    import app.models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate_sqlite_schema()
