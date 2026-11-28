# SMART SCHOOL ERP

A reliable, offline-capable web-based School ERP for **Shaheed Rajpal DAV Public School, Dayanand Vihar**.

Built with **React + TypeScript + Vite** (frontend) and **Python FastAPI + SQLAlchemy + SQLite** (backend).

---

## Project Structure

```
school-erp/
├── frontend/          React + TypeScript + Vite + Tailwind CSS
├── backend/           Python FastAPI + SQLAlchemy + SQLite
│   └── app/
│       ├── api/       Route handlers (versioned: /api/v1/...)
│       ├── core/      Config, database engine, security utilities
│       ├── models/    SQLAlchemy ORM models
│       ├── schemas/   Pydantic request/response schemas
│       ├── services/  Business logic layer
│       └── permissions/ Role-based access control helpers
├── docs/
│   ├── ui/            UI reference images
│   ├── workflows/     Workflow diagrams
│   ├── database/      ER diagrams and schema docs
│   └── decisions/     Architecture decision records (ADRs)
├── scripts/           Utility scripts (seed data, migrations, etc.)
├── .env.example       Environment variable template
└── .gitignore
```

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | 18 LTS or later |
| Python | 3.12 |
| Git | Any recent version |

---

## Quick Start

### 1. Clone and configure environment

```bash
git clone <repo-url> school-erp
cd school-erp
cp .env.example .env          # Edit values as needed
```

### 2. Start the Backend

```powershell
cd backend
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API: http://127.0.0.1:8000
- Swagger docs: http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc
- Health check: http://127.0.0.1:8000/health

### 3. Start the Frontend

```powershell
cd frontend
npm install
npm run dev
```

- App: http://localhost:5173

---

## Development Notes

- Use **SQLite** (`school_erp.db`) for local development — created automatically on first run.
- For production, change `DATABASE_URL` in `.env` to a PostgreSQL connection string.
- Keep `SECRET_KEY` in `.env`; never commit it.
- Use fictional/demo data only during development.

---

## Day-by-Day Progress

| Day | Focus | Status |
|---|---|---|
| 1 | Project scaffold, FastAPI health check, Vite frontend | ✅ Done |
| 2–14 | ERP modules (admissions, attendance, fees, HR, etc.) | Planned |

---

## License

Internal school project. All rights reserved.
