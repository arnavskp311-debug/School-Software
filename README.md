# SMART SCHOOL ERP

A robust, enterprise-grade, offline-capable web School ERP designed for **Shaheed Rajpal DAV Public School, Dayanand Vihar (DL-004)**.

Built with **React + TypeScript + Vite + Tailwind CSS** (frontend) and **Python FastAPI + SQLAlchemy + SQLite** (backend).

---

## Project Structure

```
school-erp/
├── frontend/                  React + TypeScript + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/        AppLayout, Sidebar, TopBar
│   │   │   ├── routing/       ProtectedRoute
│   │   │   └── ui/            Badge, Button, Card, Input, Spinner, Toast
│   │   ├── config/            Navigation configs with permission mappings
│   │   ├── contexts/          AuthContext (session, login, token management)
│   │   ├── pages/             LoginPage, DashboardPage, ProfilePage, Forbidden, Placeholder
│   │   ├── services/          Typed API client (authApi, healthApi)
│   │   └── types/             User, Auth, Role, Permission definitions
├── backend/                   Python FastAPI + SQLAlchemy + SQLite
│   ├── app/
│   │   ├── api/v1/            Auth and User management endpoints
│   │   ├── core/              Config, DB engine, JWT security, FastAPI dependencies
│   │   ├── models/            SQLAlchemy ORM models (User, School)
│   │   ├── permissions/       Role enum (9 roles), Permission enum (25+), mappings
│   │   ├── schemas/           Pydantic schemas (Login, Token, UserOut, UserCreate)
│   │   └── services/          User & authentication business logic
│   └── tests/                 Pytest test suites (health check & auth)
├── docs/
│   └── decisions/             Architecture Decision Records (ADR: authentication.md)
├── scripts/                   Development scripts (seed_dev_users.py)
├── .env.example               Environment template
└── README.md
```

---

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | 18 LTS or later |
| Python | 3.12 |
| Git | Any recent version |

---

## Environment Variables

### Backend (`backend/.env`)
```ini
DATABASE_URL=sqlite:///./school_erp.db
SECRET_KEY=change-this-to-a-very-secure-random-secret-key-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480
ALLOWED_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### Frontend (`frontend/.env`)
```ini
VITE_API_URL=http://127.0.0.1:8000
```

---

## Quick Start & Running Locally

### 1. Backend Setup & Run

```powershell
cd backend
# Create virtual environment if not already created
py -3.12 -m venv .venv
.venv\Scripts\Activate.ps1

# Install requirements
pip install -r requirements.txt

# Seed development users (creates default roles & bcrypt hashed passwords)
python ..\scripts\seed_dev_users.py

# Start FastAPI server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- API Server: http://127.0.0.1:8000
- Health Check: http://127.0.0.1:8000/health
- Interactive API Docs (Swagger): http://127.0.0.1:8000/docs
- ReDoc: http://127.0.0.1:8000/redoc

### 2. Frontend Setup & Run

```powershell
cd frontend
npm install
npm run dev
```

- Web Application: http://localhost:5173

---

## Default Development Accounts

During local development, use the following seeded accounts (`scripts/seed_dev_users.py`):

| Username | Default Password | Role | Description |
|---|---|---|---|
| `superadmin` | `Admin@12345` | `SUPER_ADMIN` | Full system access & role management |
| `principal` | `Principal@12345` | `PRINCIPAL` | School leadership, reports, approvals |
| `admin` | `Admin@12345` | `ADMIN` | Day-to-day administrative operations |
| `teacher` | `Teacher@12345` | `TEACHER` | Attendance, marks, class management |
| `accountant` | `Account@12345` | `ACCOUNTANT` | Fees, ledger, vouchers, payroll |
| `librarian` | `Library@12345` | `LIBRARIAN` | Book catalog, issue/return registry |

*(Note: In DEV mode, the login page features quick-select buttons to auto-populate credentials for testing.)*

---

## Role-Based Access Control (RBAC)

### 9 Supported Roles
1. `SUPER_ADMIN`
2. `PRINCIPAL`
3. `ADMIN`
4. `TEACHER`
5. `ACCOUNTANT`
6. `LIBRARIAN`
7. `TRANSPORT_MANAGER`
8. `PARENT`
9. `STUDENT`

### 25+ Granular Permissions
Permissions are categorized across functional modules:
- **System**: `system:manage`, `user:manage`, `audit:read`
- **Students**: `student:create`, `student:read`, `student:update`, `student:delete`
- **Attendance**: `attendance:mark`, `attendance:read`, `attendance:edit`
- **Academics / Exams**: `marks:entry`, `marks:read`, `report:generate`
- **Fees**: `fee:collect`, `fee:read`, `fee:manage`
- **Payroll**: `payroll:process`, `payroll:read`
- **Transport**: `transport:manage`, `transport:read`
- **Library**: `library:manage`, `library:read`
- **Communications**: `sms:send`, `sms:read`

Frontend routes and navigation items dynamically adapt based on the authenticated user's permissions. Backend routes strictly enforce authorization using the `require_permission()` FastAPI dependency.

---

## Running Tests

### Backend Unit & Integration Tests (42 tests)
```powershell
cd backend
$env:PYTHONPATH = "C:\Users\DAV-3\Desktop\Project\school-erp\backend"
.venv\Scripts\python.exe -m pytest tests/ -v
```

### Frontend TypeScript & Production Build Verification
```powershell
cd frontend
npx tsc --noEmit
npm run build
```

---

## Day-by-Day Implementation Roadmap

| Day | Focus Area | Status | Deliverables |
|---|---|---|---|
| **Day 1** | Project Scaffold & Core Setup | ✅ Done | FastAPI + SQLite, Vite + React + Tailwind, /health endpoint, clean layout |
| **Day 2** | Auth, RBAC & Premium UI Shell | ✅ Done | JWT Auth, 9 Roles, 25+ Permissions, Login page, Protected routes, UI components |
| **Day 3** | Professional Dashboard & Navigation | ✅ Done | Role-based Dashboards (Admin, Principal, Teacher, Accountant), SVG Charts, Global Search (Ctrl+K), Notifications |
| **Day 4** | Student Admission & Enquiry System | ✅ Done | Enquiry management, Application drafts, Document upload & verification, Atomic admission approval, Student record creation |
| **Day 5** | Academic Structure & Attendance Register | Planned | CBSE curriculum, classes, 1-click bulk attendance |
| **Day 6** | Exam & Marks Entry Module | Planned | Class 3-7 marksheets, CBSE grading scale |
| **Day 7** | CBSE Report Card Generator | Planned | Printable PDF report cards |
| **Day 8** | Fees Counter & Receipt Ledger | Planned | Live receipt numbering, fee vouchers, heads |
| **Day 9** | Teacher & Staff Payroll | Planned | Basic, DA, HRA, PF/TDS calculations, payslips |
| **Day 10** | Transport & Bus Routes | Planned | Bus routes DL-01 to DL-06, stop allotments |
| **Day 11** | Library Management System | Planned | Book catalog, borrow/return workflows |
| **Day 12** | Offline Sync Engine & SMS Gateway | Planned | Offline SQLite queuing & cloud sync worker |
| **Day 13** | End-to-End Testing & Auditing | Planned | Full system smoke tests, security auditing |
| **Day 14** | Production Packaging & Deployment | Planned | Standalone distribution & deployment setup |

---

## License

Proprietary — Developed for Shaheed Rajpal DAV Public School, Dayanand Vihar.
