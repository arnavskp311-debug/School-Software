# Authentication & Authorization Architecture

**Day 2 — Smart School ERP**  
**Date:** 29 November 2026

---

## Authentication Architecture

**Method:** Stateless JWT (JSON Web Token) Bearer tokens

**Flow:**
1. User submits username/password to `POST /api/auth/login/json`
2. Backend verifies credentials using bcrypt password comparison
3. On success, server signs a JWT with `HS256` and returns it
4. Frontend stores the token in `localStorage` under `erp_access_token`
5. All subsequent requests include `Authorization: Bearer <token>`
6. Backend validates the JWT on every protected route

**Token claims:**
- `sub` — user ID
- `role` — user role
- `username` — for display
- `exp` — expiry (default 60 minutes)
- `iat` — issued at

**Token expiry:** 60 minutes (configurable via `ACCESS_TOKEN_EXPIRE_MINUTES` env var)

**Password hashing:** bcrypt via passlib (cost factor 12)

---

## Authorization Architecture

**Backend enforcement:** Every protected route uses a FastAPI dependency.

```
get_current_user()           → validates JWT, fetches User from DB
get_current_active_user()    → rejects is_active=False accounts
require_permission(perm)     → factory: checks ROLE_PERMISSIONS map
```

**Frontend enforcement:** `ProtectedRoute` component wraps every route.
- Unauthenticated → redirect to `/login`
- Authenticated but missing permission → renders `<Forbidden />`

> [!IMPORTANT]
> Backend permission checks are the authoritative source of truth.
> Frontend hiding is secondary and cosmetic.

---

## Role System

| Role | Description |
|---|---|
| `SUPER_ADMIN` | Full system access |
| `PRINCIPAL` | School-wide view + approvals |
| `ADMIN` | Administration, admissions, users |
| `TEACHER` | Assigned classes, attendance, marks |
| `ACCOUNTANT` | Fees, finance, reports |
| `LIBRARIAN` | Library management |
| `TRANSPORT_MANAGER` | Routes, vehicles |
| `PARENT` | View their child's records |
| `STUDENT` | View own records |

---

## Permission System

Permissions are defined in `app/permissions/roles.py` as `Permission` enum values.
Role-to-permission mapping is in `ROLE_PERMISSIONS` dict.

**Key permissions (sample):**
- `dashboard.view`, `students.view/create/update/delete`
- `admissions.view/create/approve`
- `attendance.view/mark`
- `fees.view/collect/refund`
- `staff.view/manage`
- `reports.view/export`
- `settings.view/manage`
- `users.view/manage`

---

## Security Decisions

1. **bcrypt** (not MD5/SHA) — resistant to rainbow tables
2. **JWT stateless** — simple for local dev; production should add refresh tokens + blacklist
3. **Secret key in env var** — never committed to git
4. **Inactive users** blocked at login (HTTP 403)
5. **Backend enforces permissions** — hiding UI is not sufficient
6. **No sensitive info in tokens** — no passwords, no PII beyond username/role
7. **CORS** restricted to frontend origin only
8. **Logs** never output passwords (passlib/bcrypt handles internally)

---

## Production Considerations

- Replace `sqlite:///./school_erp.db` with PostgreSQL
- Use short-lived access tokens (15 min) + refresh tokens stored in `httpOnly` cookies
- Implement token blacklist / revocation table for logout
- Enable HTTPS (`uvicorn --ssl-certfile`)
- Rotate `SECRET_KEY` on compromise; all existing tokens will instantly invalidate
- Consider rate-limiting `/api/auth/login` endpoint
- Use Alembic for migrations (already in requirements)
