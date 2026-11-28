"""FastAPI application entry point."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.database import init_db
from app.api.v1.health import router as health_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Startup: initialise SQLite tables. Shutdown: nothing needed for SQLite."""
    init_db()
    yield


app = FastAPI(
    title="Smart School ERP API",
    version="1.0.0",
    description=(
        "Backend for Shaheed Rajpal DAV Public School, Dayanand Vihar. "
        "Day 1 scaffold — health check and DB initialisation."
    ),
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

# Root redirect to docs
@app.get("/", include_in_schema=False)
def root():
    return {"message": "Smart School ERP API — visit /docs for API documentation"}
