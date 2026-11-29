"""Pydantic schemas for School ERP Dashboard."""

from typing import List, Optional
from pydantic import BaseModel


class KPICardData(BaseModel):
    id: str
    title: str
    value: str
    subtitle: Optional[str] = None
    trend: Optional[str] = None
    trend_type: str = "up"  # "up" | "down" | "neutral"
    icon: str  # "students" | "staff" | "classes" | "attendance" | "fees" | "pending"
    color: str = "blue"  # "blue" | "emerald" | "purple" | "amber" | "rose"


class AttendancePoint(BaseModel):
    label: str  # e.g. "Mon", "Tue"
    present_pct: float
    absent_pct: float


class AttendanceTrendResponse(BaseModel):
    period: str
    points: List[AttendancePoint]
    average_present: float
    is_demo: bool = True


class FeeCollectionResponse(BaseModel):
    period: str
    collected_amount: float
    pending_amount: float
    total_demand: float
    collected_pct: float
    currency: str = "INR"
    is_demo: bool = True


class ActivityItem(BaseModel):
    id: str
    title: str
    description: Optional[str] = None
    actor: str
    time_ago: str
    category: str  # "admission" | "fee" | "notice" | "attendance" | "exam"
    type: str  # "primary" | "success" | "warning" | "info"


class UpcomingEventItem(BaseModel):
    id: str
    title: str
    date_formatted: str  # e.g. "May 02 2025"
    time_range: str      # e.g. "10:00 AM - 12:00 PM"
    category: str        # "Meeting" | "Exam" | "Holiday" | "Activity"
    color: str           # "blue" | "purple" | "emerald" | "amber"


class NotificationItem(BaseModel):
    id: str
    title: str
    time_ago: str
    is_read: bool = False
    type: str = "info"  # "info" | "warning" | "success" | "alert"
    link: Optional[str] = None


class QuickActionItem(BaseModel):
    id: str
    title: str
    icon: str
    route: str
    required_permission: Optional[str] = None
    is_implemented: bool = False


class DashboardSummaryResponse(BaseModel):
    role: str
    welcome_name: str
    session: str
    current_date: str
    kpis: List[KPICardData]
    upcoming_events: List[UpcomingEventItem]
    quick_actions: List[QuickActionItem]
    is_demo: bool = True
