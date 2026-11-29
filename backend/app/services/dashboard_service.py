"""Dashboard service: aggregates role-specific statistics, analytics, activities and notifications."""

from datetime import datetime
from typing import List
from sqlalchemy.orm import Session

from app.models.user import User
from app.permissions.roles import Role
from app.services import school_service
from app.schemas.dashboard import (
    KPICardData,
    AttendancePoint,
    AttendanceTrendResponse,
    FeeCollectionResponse,
    ActivityItem,
    UpcomingEventItem,
    NotificationItem,
    QuickActionItem,
    DashboardSummaryResponse,
)


def get_dashboard_summary(user: User, db: Session) -> DashboardSummaryResponse:
    """Generate role-based KPI summary for the current user."""
    today = datetime.now()
    formatted_date = today.strftime("%A, %B %d, %Y")
    session_str = school_service.get_current_session_name(db)
    welcome_name = user.full_name or user.username

    # Count real users from DB if available
    db_users_count = db.query(User).count()
    staff_count = db.query(User).filter(User.role.in_([Role.TEACHER, Role.ADMIN, Role.PRINCIPAL, Role.ACCOUNTANT])).count()

    kpis: List[KPICardData] = []
    quick_actions: List[QuickActionItem] = []

    if user.role in [Role.SUPER_ADMIN, Role.ADMIN]:
        kpis = [
            KPICardData(
                id="kpi-students",
                title="Total Students",
                value="1,248",
                subtitle="Active enrolments",
                trend="5%",
                trend_type="up",
                icon="students",
                color="blue",
            ),
            KPICardData(
                id="kpi-staff",
                title="Total Staff",
                value=str(max(142, staff_count)),
                subtitle="Faculty & administration",
                trend="2%",
                trend_type="up",
                icon="staff",
                color="emerald",
            ),
            KPICardData(
                id="kpi-classes",
                title="Total Classes",
                value="52",
                subtitle="Pre-Primary to Class 12",
                trend="0%",
                trend_type="neutral",
                icon="classes",
                color="purple",
            ),
            KPICardData(
                id="kpi-attendance",
                title="Today's Attendance",
                value="96%",
                subtitle="Overall campus rate",
                trend="1%",
                trend_type="up",
                icon="attendance",
                color="amber",
            ),
        ]
        quick_actions = [
            QuickActionItem(id="qa-student", title="Add Student", icon="user-plus", route="/students/new", required_permission="students.create", is_implemented=False),
            QuickActionItem(id="qa-attendance", title="Mark Attendance", icon="calendar-check", route="/attendance", required_permission="attendance.mark", is_implemented=False),
            QuickActionItem(id="qa-fee", title="Collect Fee", icon="credit-card", route="/fees", required_permission="fees.collect", is_implemented=False),
            QuickActionItem(id="qa-notice", title="Create Notice", icon="megaphone", route="/communication", required_permission="communication.send", is_implemented=False),
            QuickActionItem(id="qa-reports", title="View Reports", icon="bar-chart", route="/reports", required_permission="reports.view", is_implemented=False),
            QuickActionItem(id="qa-more", title="More Options", icon="more-horizontal", route="/settings", required_permission="settings.view", is_implemented=False),
        ]

    elif user.role == Role.PRINCIPAL:
        kpis = [
            KPICardData(
                id="kpi-students",
                title="Total Students",
                value="1,248",
                subtitle="Across 52 Sections",
                trend="5%",
                trend_type="up",
                icon="students",
                color="blue",
            ),
            KPICardData(
                id="kpi-student-att",
                title="Student Attendance",
                value="96.2%",
                subtitle="Present today",
                trend="1.5%",
                trend_type="up",
                icon="attendance",
                color="emerald",
            ),
            KPICardData(
                id="kpi-staff-att",
                title="Staff Attendance",
                value="98.5%",
                subtitle="140 of 142 on duty",
                trend="0%",
                trend_type="neutral",
                icon="staff",
                color="purple",
            ),
            KPICardData(
                id="kpi-admissions",
                title="Pending Admissions",
                value="18",
                subtitle="Under review",
                trend="3",
                trend_type="up",
                icon="pending",
                color="amber",
            ),
        ]
        quick_actions = [
            QuickActionItem(id="qa-reports", title="Academic Reports", icon="file-text", route="/reports", required_permission="reports.view", is_implemented=False),
            QuickActionItem(id="qa-admissions", title="Approve Admissions", icon="user-check", route="/admissions", required_permission="admissions.approve", is_implemented=False),
            QuickActionItem(id="qa-staff", title="Staff Directory", icon="users", route="/staff", required_permission="staff.view", is_implemented=False),
            QuickActionItem(id="qa-notice", title="Broadcast Notice", icon="megaphone", route="/communication", required_permission="communication.send", is_implemented=False),
            QuickActionItem(id="qa-exams", title="Exam Schedule", icon="award", route="/exams", required_permission="exams.view", is_implemented=False),
            QuickActionItem(id="qa-more", title="School Profile", icon="settings", route="/settings", required_permission="settings.view", is_implemented=False),
        ]

    elif user.role == Role.TEACHER:
        kpis = [
            KPICardData(
                id="kpi-teacher-classes",
                title="Assigned Classes",
                value="3",
                subtitle="Class 9-A, 10-A, 10-B",
                trend="124 Students",
                trend_type="neutral",
                icon="classes",
                color="blue",
            ),
            KPICardData(
                id="kpi-teacher-timetable",
                title="Today's Timetable",
                value="4 Periods",
                subtitle="Next: Class 10-A (10:30 AM)",
                trend="On Schedule",
                trend_type="up",
                icon="attendance",
                color="emerald",
            ),
            KPICardData(
                id="kpi-teacher-pending-att",
                title="Attendance Pending",
                value="1 Class",
                subtitle="Section 10-B period 5",
                trend="Urgent",
                trend_type="down",
                icon="pending",
                color="amber",
            ),
            KPICardData(
                id="kpi-teacher-exams",
                title="Upcoming Exams",
                value="Term 1",
                subtitle="Starts in 12 days",
                trend="Syllabus 90%",
                trend_type="neutral",
                icon="students",
                color="purple",
            ),
        ]
        quick_actions = [
            QuickActionItem(id="qa-attendance", title="Mark Class Attendance", icon="calendar-check", route="/attendance", required_permission="attendance.mark", is_implemented=False),
            QuickActionItem(id="qa-marks", title="Enter Marks", icon="edit-3", route="/exams", required_permission="exams.manage", is_implemented=False),
            QuickActionItem(id="qa-students", title="My Students", icon="users", route="/students", required_permission="students.view", is_implemented=False),
            QuickActionItem(id="qa-hw", title="Post Assignment", icon="book-open", route="/academics", required_permission="academics.view", is_implemented=False),
            QuickActionItem(id="qa-notice", title="Class Notice", icon="megaphone", route="/communication", required_permission="communication.view", is_implemented=False),
            QuickActionItem(id="qa-reports", title="Class Register", icon="file-text", route="/reports", required_permission="reports.view", is_implemented=False),
        ]

    elif user.role == Role.ACCOUNTANT:
        kpis = [
            KPICardData(
                id="kpi-today-fee",
                title="Today's Fee Collection",
                value="₹1,45,000",
                subtitle="24 receipts issued",
                trend="8%",
                trend_type="up",
                icon="fees",
                color="emerald",
            ),
            KPICardData(
                id="kpi-monthly-fee",
                title="Monthly Collection",
                value="₹12,48,000",
                subtitle="April 2025 cycle",
                trend="12%",
                trend_type="up",
                icon="fees",
                color="blue",
            ),
            KPICardData(
                id="kpi-pending-fee",
                title="Pending Dues",
                value="₹3,52,000",
                subtitle="Quarter 1 balance",
                trend="22%",
                trend_type="down",
                icon="pending",
                color="amber",
            ),
            KPICardData(
                id="kpi-defaulters",
                title="Fee Defaulters",
                value="28",
                subtitle="Accounts flagged",
                trend="-4",
                trend_type="neutral",
                icon="staff",
                color="rose",
            ),
        ]
        quick_actions = [
            QuickActionItem(id="qa-fee", title="Collect Fee", icon="credit-card", route="/fees", required_permission="fees.collect", is_implemented=False),
            QuickActionItem(id="qa-receipt", title="Search Receipt", icon="search", route="/fees", required_permission="fees.view", is_implemented=False),
            QuickActionItem(id="qa-defaulters", title="Defaulters List", icon="alert-circle", route="/fees", required_permission="fees.view", is_implemented=False),
            QuickActionItem(id="qa-payroll", title="Staff Payroll", icon="dollar-sign", route="/payroll", required_permission="payroll.read", is_implemented=False),
            QuickActionItem(id="qa-reports", title="Financial Ledger", icon="file-text", route="/reports", required_permission="reports.export", is_implemented=False),
            QuickActionItem(id="qa-reminder", title="Send Fee Reminders", icon="send", route="/communication", required_permission="communication.send", is_implemented=False),
        ]

    else:
        # Default fallback for other roles
        kpis = [
            KPICardData(
                id="kpi-default-school",
                title="Academic Session",
                value=session_str,
                subtitle="Shaheed Rajpal DAV",
                trend="Active",
                trend_type="neutral",
                icon="classes",
                color="blue",
            )
        ]
        quick_actions = [
            QuickActionItem(id="qa-profile", title="View Profile", icon="user", route="/profile", is_implemented=True),
        ]

    upcoming_events = [
        UpcomingEventItem(
            id="evt-1",
            title="PTM Meeting (Classes 6 to 10)",
            date_formatted="May 02 2025",
            time_range="10:00 AM - 12:00 PM",
            category="Meeting",
            color="blue",
        ),
        UpcomingEventItem(
            id="evt-2",
            title="Annual Examination Cycle Starts",
            date_formatted="May 05 2025",
            time_range="09:00 AM - 12:00 PM",
            category="Exam",
            color="purple",
        ),
        UpcomingEventItem(
            id="evt-3",
            title="Inter-House Science Exhibition",
            date_formatted="May 12 2025",
            time_range="11:00 AM - 02:00 PM",
            category="Activity",
            color="emerald",
        ),
    ]

    return DashboardSummaryResponse(
        role=user.role.value if hasattr(user.role, "value") else str(user.role),
        welcome_name=welcome_name,
        session=session_str,
        current_date=formatted_date,
        kpis=kpis,
        upcoming_events=upcoming_events,
        quick_actions=quick_actions,
        is_demo=True,
    )


def get_attendance_trend(user: User, period: str = "month") -> AttendanceTrendResponse:
    """Return attendance trend analytics (Mon - Sun)."""
    points = [
        AttendancePoint(label="Mon", present_pct=84.0, absent_pct=16.0),
        AttendancePoint(label="Tue", present_pct=88.5, absent_pct=11.5),
        AttendancePoint(label="Wed", present_pct=83.0, absent_pct=17.0),
        AttendancePoint(label="Thu", present_pct=91.0, absent_pct=9.0),
        AttendancePoint(label="Fri", present_pct=86.0, absent_pct=14.0),
        AttendancePoint(label="Sat", present_pct=92.5, absent_pct=7.5),
        AttendancePoint(label="Sun", present_pct=0.0, absent_pct=0.0),
    ]
    # Filter active school days
    active_days = [p.present_pct for p in points if p.present_pct > 0]
    avg = round(sum(active_days) / len(active_days), 1) if active_days else 0.0

    return AttendanceTrendResponse(
        period=period,
        points=points,
        average_present=avg,
        is_demo=True,
    )


def get_fee_overview(user: User, period: str = "month") -> FeeCollectionResponse:
    """Return fee collection donut data."""
    total_demand = 1600000.0
    collected_amount = 1248000.0
    pending_amount = total_demand - collected_amount
    pct = round((collected_amount / total_demand) * 100, 1)

    return FeeCollectionResponse(
        period=period,
        collected_amount=collected_amount,
        pending_amount=pending_amount,
        total_demand=total_demand,
        collected_pct=pct,
        currency="INR",
        is_demo=True,
    )


def get_recent_activities(user: User, limit: int = 10) -> List[ActivityItem]:
    """Return role-filtered recent audit & activity log entries with explicit demo labels."""
    activities = [
        ActivityItem(
            id="act-demo-1",
            title="[DEMO] New admission recorded",
            description="Demo Record · Enrolment confirmed for Demo Pupil Alpha (Class 1-A)",
            actor="System Demo",
            time_ago="2 hours ago",
            category="admission",
            type="success",
        ),
        ActivityItem(
            id="act-demo-2",
            title="[DEMO] Fee receipt generated",
            description="Demo Record · Fee receipt #DEMO-16255 generated for Roll No. DEMO-2025-008",
            actor="System Demo",
            time_ago="3 hours ago",
            category="fee",
            type="primary",
        ),
        ActivityItem(
            id="act-demo-3",
            title="[DEMO] New notice published",
            description="Demo Record · 'Sample School Notice' published to demonstration portal",
            actor="System Demo",
            time_ago="4 hours ago",
            category="notice",
            type="info",
        ),
        ActivityItem(
            id="act-demo-4",
            title="[DEMO] Attendance marked",
            description="Demo Record · Daily morning attendance marked for Class 10-A (Sample Overview)",
            actor="System Demo",
            time_ago="5 hours ago",
            category="attendance",
            type="warning",
        ),
    ]
    return activities[:limit]


def get_notifications(user: User) -> List[NotificationItem]:
    """Return notifications for the current user."""
    return [
        NotificationItem(
            id="notif-1",
            title="New admission request from online enquiry portal",
            time_ago="2 hours ago",
            is_read=False,
            type="alert",
            link="/admissions",
        ),
        NotificationItem(
            id="notif-2",
            title="Fee payment received via Net Banking (Receipt #16256)",
            time_ago="3 hours ago",
            is_read=False,
            type="info",
            link="/fees",
        ),
        NotificationItem(
            id="notif-3",
            title="CBSE circular uploaded on Board Examination guidelines",
            time_ago="1 day ago",
            is_read=True,
            type="info",
            link="/academics",
        ),
    ]
