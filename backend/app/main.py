"""FastAPI application entry point — Day 2."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import init_db
from app.api.v1.health import router as health_router
from app.api.v1.auth import router as auth_router
from app.api.v1.users import router as users_router
from app.api.v1.dashboard import router as dashboard_router
from app.api.v1.admissions import router as admissions_router
from app.api.v1.settings import router as settings_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Startup: initialise SQLite tables."""
    init_db()
    yield


app = FastAPI(
    title="Smart School ERP API",
    version="4.0.0",
    description="Backend for Shaheed Rajpal DAV Public School — Day 4: Student Admission & Enquiry System.",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(health_router)
app.include_router(auth_router)
app.include_router(users_router)
app.include_router(dashboard_router)
app.include_router(admissions_router)
app.include_router(settings_router)


@app.get("/", include_in_schema=False)
def root():
    return {"message": "Smart School ERP API — visit /docs for API documentation"}
