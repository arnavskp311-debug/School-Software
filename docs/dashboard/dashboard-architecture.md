# SMART SCHOOL ERP — Dashboard Architecture & Specification

> **Module:** Role-Based Dashboard & Analytics  
> **Status:** Day 3 Milestone Complete ✅  
> **Target Audience:** Shaheed Rajpal DAV Public School (DL-004) Administration & Staff  

---

## 1. Overview & Visual Design Language

The Smart School ERP Dashboard adheres to a commercial, enterprise-grade design system:
- **Dark Navy Sidebar (`#0B1528`)**: High-contrast, clean typographic hierarchy with golden crest logo, collapsible accordion navigation, and live Academic Session indicator.
- **Top Navigation Bar (`#FFFFFF`)**: Responsive layout with global search bar (`Ctrl + K` palette shortcut), real-time notification bell with counter badge, user profile card, and quick logout.
- **Surface & Cards (`#F8F7F4` / `#FFFFFF`)**: Crisp cards with subtle elevation (`shadow-sm`), rounded corners (`rounded-2xl`), and domain-matched color accents (Blue `#2563EB`, Emerald `#10B981`, Purple `#8B5CF6`, Amber `#F59E0B`, Rose `#EF4444`).
- **Interactive SVG Charts**: Dual-series Attendance Trend Line Chart (Mon–Sun) and Circular Fee Collection Donut Ring (78% collected vs 22% pending) built with lightweight zero-dependency SVG vector math.

---

## 2. Role-Based Dashboards

The dashboard adapts dynamically to the authenticated user's role and granular permissions. Backend APIs enforce security and refuse unauthorized data extraction.

| Role | Primary KPI Metrics | Middle Visualizations | Key Actions |
|---|---|---|---|
| **SUPER_ADMIN / ADMIN** | Total Students (1,248), Total Staff (142), Total Classes (52), Today's Attendance (96%) | Attendance Overview (Line), Fee Collection (Donut), Recent Activities Timeline | Add Student, Mark Attendance, Collect Fee, Create Notice, View Reports |
| **PRINCIPAL** | Total Students (1,248), Student Attendance (96.2%), Staff Attendance (98.5%), Pending Admissions (18) | Campus Attendance Trend, Fee Performance, School-wide Activities | Academic Reports, Approve Admissions, Staff Directory, Broadcast Notice |
| **TEACHER** | Assigned Classes (3), Today's Timetable (4 Periods), Attendance Pending (1 Class), Upcoming Exams (Term 1) | Attendance Overview, Class Syllabus Progress Bars, Class Timeline | Mark Attendance, Enter Marks, My Students, Post Assignment |
| **ACCOUNTANT** | Today's Collection (₹1.45L), Monthly Collection (₹12.48L), Pending Dues (₹3.52L), Fee Defaulters (28) | Financial Fee Donut Ring, Attendance Trend, Fee Receipts Timeline | Collect Fee, Search Receipt, Defaulters List, Staff Payroll |

---

## 3. Backend API Endpoints

All dashboard endpoints reside under `/api/dashboard` and strictly require authentication via JWT Bearer tokens:

### `GET /api/dashboard/summary`
- **Permission Required**: `dashboard.view`
- **Output**: Role-specific KPI metrics, upcoming events, quick actions, session metadata.
- **Demo Data Indicator**: Returns `is_demo: true` when live module tables are pending creation.

### `GET /api/dashboard/attendance`
- **Permission Required**: `attendance.view`
- **Query Param**: `period` (`month` | `week` | `year`)
- **Output**: Array of data points (`Mon` through `Sun`) with `present_pct` and `absent_pct`.

### `GET /api/dashboard/fees`
- **Permission Required**: `fees.view`
- **Query Param**: `period` (`month` | `week` | `year`)
- **Security Check**: Returns `403 Forbidden` if accessed by non-authorized roles (e.g. Teachers).
- **Output**: `collected_amount`, `pending_amount`, `total_demand`, `collected_pct`.

### `GET /api/dashboard/activities`
- **Permission Required**: `dashboard.view`
- **Query Param**: `limit` (1 to 50)
- **Output**: Chronological audit trail items with category badge, actor, and relative timestamp.

### `GET /api/dashboard/notifications`
- **Auth Required**: Current Active User
- **Output**: List of pending notifications with unread status and navigation links.

### `POST /api/dashboard/notifications/{id}/read`
- **Auth Required**: Current Active User
- **Action**: Marks specific notification as read.

### `POST /api/dashboard/notifications/mark-all-read`
- **Auth Required**: Current Active User
- **Action**: Clears unread notification badges.

### `GET /api/dashboard/search`
- **Auth Required**: Current Active User
- **Query Param**: `q` (min 2 chars, max 100 chars)
- **Output**: Real-time matching ERP modules, navigation shortcuts, and directory records.

---

## 4. Frontend Component Hierarchy

```
frontend/src/
├── components/
│   ├── layout/
│   │   ├── AppLayout.tsx               Main application shell
│   │   ├── Sidebar.tsx                 Dark Navy navigation with collapsible groups
│   │   └── TopBar.tsx                  Global search, notification bell, profile & logout
│   └── dashboard/
│       ├── GlobalSearchModal.tsx       Ctrl+K accessible search palette
│       ├── NotificationDropdown.tsx    Real-time notifications menu
│       ├── KPICard.tsx                 Metric card with trend pill & SVG sparkline
│       ├── AttendanceChart.tsx         Dual-series SVG Attendance Line Chart
│       ├── FeeDonutChart.tsx           Interactive SVG Donut Fee Collection Chart
│       ├── RecentActivitiesCard.tsx    Audit and activity timeline
│       ├── QuickActionsCard.tsx        2x3 interactive action tiles
│       ├── UpcomingEventsCard.tsx      Calendar events with date badges
│       └── DashboardNotificationsCard. Bottom-row notification widget
└── pages/
    └── DashboardPage.tsx               Master responsive dashboard container
```

---

## 5. Demo Data Policy

1. **Explicit Tagging**: All statistics derived prior to module implementation carry `is_demo: true` metadata.
2. **Visual Transparency**: The dashboard prominently displays a soft amber banner notifying operators that demo metrics are active.
3. **Seamless Transition**: In Days 4–12, as the Student Information System (Day 4), Attendance Register (Day 5), and Fees Counter (Day 8) database tables are created, queries will seamlessly transition from demo metrics to live SQLite/PostgreSQL aggregation queries without altering dashboard UI contracts.
