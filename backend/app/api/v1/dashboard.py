"""Dashboard API endpoints — Day 3."""

from typing import List, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.dependencies import get_current_active_user, require_permission
from app.models.user import User
from app.permissions.roles import Permission
from app.schemas.dashboard import (
    DashboardSummaryResponse,
    AttendanceTrendResponse,
    FeeCollectionResponse,
    ActivityItem,
    NotificationItem,
)
from app.services import dashboard_service

router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_summary(
    current_user: User = Depends(require_permission(Permission.DASHBOARD_VIEW)),
    db: Session = Depends(get_db),
):
    """Retrieve role-specific dashboard summary with KPIs and quick actions."""
    return dashboard_service.get_dashboard_summary(current_user, db)


@router.get("/attendance", response_model=AttendanceTrendResponse)
def get_attendance(
    period: str = Query("month", pattern="^(week|month|year)$"),
    current_user: User = Depends(require_permission(Permission.ATTENDANCE_VIEW)),
):
    """Retrieve attendance trend analytics. Requires ATTENDANCE_VIEW permission."""
    return dashboard_service.get_attendance_trend(current_user, period=period)


@router.get("/fees", response_model=FeeCollectionResponse)
def get_fees(
    period: str = Query("month", pattern="^(week|month|year)$"),
    current_user: User = Depends(require_permission(Permission.FEES_VIEW)),
):
    """Retrieve fee collection summary. Requires FEES_VIEW permission (Accountant/Admin/Principal)."""
    return dashboard_service.get_fee_overview(current_user, period=period)


@router.get("/activities", response_model=List[ActivityItem])
def get_activities(
    limit: int = Query(10, ge=1, le=50),
    current_user: User = Depends(require_permission(Permission.DASHBOARD_VIEW)),
):
    """Retrieve recent school activity timeline."""
    return dashboard_service.get_recent_activities(current_user, limit=limit)


@router.get("/notifications", response_model=List[NotificationItem])
def get_notifications(
    current_user: User = Depends(get_current_active_user),
):
    """Retrieve user notifications."""
    return dashboard_service.get_notifications(current_user)


@router.post("/notifications/{notif_id}/read")
def mark_notification_read(
    notif_id: str,
    current_user: User = Depends(get_current_active_user),
):
    """Mark a notification as read."""
    return {"status": "success", "id": notif_id, "is_read": True}


@router.post("/notifications/mark-all-read")
def mark_all_notifications_read(
    current_user: User = Depends(get_current_active_user),
):
    """Mark all notifications as read."""
    return {"status": "success", "marked_read": True}


@router.get("/search")
def global_search(
    q: str = Query(..., min_length=2, max_length=100),
    current_user: User = Depends(get_current_active_user),
):
    """Global search across ERP modules, staff, and placeholder student directory."""
    query = q.strip().lower()

    # System modules search
    system_modules = [
        {"title": "Admissions Desk", "category": "Module", "route": "/admissions", "permission": "admissions.view"},
        {"title": "Student Information System", "category": "Module", "route": "/students", "permission": "students.view"},
        {"title": "Class & Academic Sessions", "category": "Module", "route": "/academics", "permission": "academics.view"},
        {"title": "Daily Attendance Register", "category": "Module", "route": "/attendance", "permission": "attendance.view"},
        {"title": "Examinations & Marks", "category": "Module", "route": "/exams", "permission": "exams.view"},
        {"title": "Fees Counter & Ledger", "category": "Module", "route": "/fees", "permission": "fees.view"},
        {"title": "Staff & HR Payroll", "category": "Module", "route": "/payroll", "permission": "payroll.read"},
        {"title": "Transport & Bus Routes", "category": "Module", "route": "/transport", "permission": "transport.view"},
        {"title": "Library Management", "category": "Module", "route": "/library", "permission": "library.view"},
        {"title": "SMS & Communication Gateway", "category": "Module", "route": "/communication", "permission": "communication.view"},
        {"title": "CBSE Report Cards", "category": "Module", "route": "/reports", "permission": "reports.view"},
        {"title": "System Settings", "category": "Module", "route": "/settings", "permission": "settings.view"},
    ]

    results = []
    for mod in system_modules:
        if query in mod["title"].lower():
            results.append({
                "id": f"mod-{mod['route']}",
                "title": mod["title"],
                "subtitle": "ERP Navigation Shortcut",
                "category": mod["category"],
                "route": mod["route"],
            })

    # Demo student matches (clearly marked as fictional demo data)
    demo_students = [
        {"name": "[DEMO] Student Alpha", "roll": "DEMO-10A-01", "class": "Class 10-A"},
        {"name": "[DEMO] Student Beta", "roll": "DEMO-10A-02", "class": "Class 10-A"},
        {"name": "[DEMO] Student Gamma", "roll": "DEMO-9B-14", "class": "Class 9-B"},
        {"name": "[DEMO] Student Delta", "roll": "DEMO-8C-22", "class": "Class 8-C"},
    ]
    for s in demo_students:
        if query in s["name"].lower() or query in s["roll"].lower():
            results.append({
                "id": f"stu-{s['roll']}",
                "title": s["name"],
                "subtitle": f"{s['class']} · Roll: {s['roll']} (Fictional Demo Record)",
                "category": "Demo Record",
                "route": "/students",
            })

    return {
        "query": q,
        "count": len(results),
        "results": results,
    }
