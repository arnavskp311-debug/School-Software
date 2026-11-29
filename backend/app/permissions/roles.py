"""Role and permission definitions.

All role-to-permission mappings live here. Never scatter role checks
throughout route handlers — always call has_permission() or require_permission().
"""

from enum import Enum
from typing import FrozenSet


class Role(str, Enum):
    SUPER_ADMIN = "SUPER_ADMIN"
    PRINCIPAL = "PRINCIPAL"
    ADMIN = "ADMIN"
    TEACHER = "TEACHER"
    ACCOUNTANT = "ACCOUNTANT"
    LIBRARIAN = "LIBRARIAN"
    TRANSPORT_MANAGER = "TRANSPORT_MANAGER"
    PARENT = "PARENT"
    STUDENT = "STUDENT"


class Permission(str, Enum):
    # Dashboard
    DASHBOARD_VIEW = "dashboard.view"

    # Students
    STUDENTS_VIEW = "students.view"
    STUDENTS_CREATE = "students.create"
    STUDENTS_UPDATE = "students.update"
    STUDENTS_DELETE = "students.delete"

    # Admissions
    ADMISSIONS_VIEW = "admissions.view"
    ADMISSIONS_CREATE = "admissions.create"
    ADMISSIONS_UPDATE = "admissions.update"
    ADMISSIONS_DELETE = "admissions.delete"
    ADMISSIONS_SUBMIT = "admissions.submit"
    ADMISSIONS_REVIEW = "admissions.review"
    ADMISSIONS_APPROVE = "admissions.approve"
    ADMISSIONS_REJECT = "admissions.reject"
    ADMISSIONS_VERIFY_DOCS = "admissions.verify_documents"
    ADMISSIONS_DOWNLOAD_DOCS = "admissions.download_documents"
    ADMISSIONS_VIEW_REPORTS = "admissions.view_reports"

    # Attendance
    ATTENDANCE_VIEW = "attendance.view"
    ATTENDANCE_MARK = "attendance.mark"

    # Academics
    ACADEMICS_VIEW = "academics.view"
    ACADEMICS_MANAGE = "academics.manage"

    # Exams
    EXAMS_VIEW = "exams.view"
    EXAMS_MANAGE = "exams.manage"

    # Fees
    FEES_VIEW = "fees.view"
    FEES_COLLECT = "fees.collect"
    FEES_REFUND = "fees.refund"

    # Staff / HR
    STAFF_VIEW = "staff.view"
    STAFF_MANAGE = "staff.manage"

    # Transport
    TRANSPORT_VIEW = "transport.view"
    TRANSPORT_MANAGE = "transport.manage"

    # Library
    LIBRARY_VIEW = "library.view"
    LIBRARY_MANAGE = "library.manage"

    # Communication
    COMMUNICATION_VIEW = "communication.view"
    COMMUNICATION_SEND = "communication.send"

    # Reports
    REPORTS_VIEW = "reports.view"
    REPORTS_EXPORT = "reports.export"

    # Settings
    SETTINGS_VIEW = "settings.view"
    SETTINGS_MANAGE = "settings.manage"

    # Users
    USERS_VIEW = "users.view"
    USERS_MANAGE = "users.manage"


# Full permission sets per role
_ALL: FrozenSet[Permission] = frozenset(Permission)

ROLE_PERMISSIONS: dict[Role, FrozenSet[Permission]] = {
    Role.SUPER_ADMIN: _ALL,

    Role.PRINCIPAL: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.STUDENTS_VIEW, Permission.STUDENTS_UPDATE,
        Permission.ADMISSIONS_VIEW, Permission.ADMISSIONS_CREATE, Permission.ADMISSIONS_UPDATE,
        Permission.ADMISSIONS_SUBMIT, Permission.ADMISSIONS_REVIEW, Permission.ADMISSIONS_APPROVE,
        Permission.ADMISSIONS_REJECT, Permission.ADMISSIONS_VERIFY_DOCS, Permission.ADMISSIONS_DOWNLOAD_DOCS,
        Permission.ADMISSIONS_VIEW_REPORTS,
        Permission.ATTENDANCE_VIEW,
        Permission.ACADEMICS_VIEW, Permission.ACADEMICS_MANAGE,
        Permission.EXAMS_VIEW, Permission.EXAMS_MANAGE,
        Permission.FEES_VIEW,
        Permission.STAFF_VIEW, Permission.STAFF_MANAGE,
        Permission.TRANSPORT_VIEW,
        Permission.LIBRARY_VIEW,
        Permission.COMMUNICATION_VIEW, Permission.COMMUNICATION_SEND,
        Permission.REPORTS_VIEW, Permission.REPORTS_EXPORT,
        Permission.SETTINGS_VIEW,
        Permission.USERS_VIEW,
    }),

    Role.ADMIN: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.STUDENTS_VIEW, Permission.STUDENTS_CREATE, Permission.STUDENTS_UPDATE,
        Permission.ADMISSIONS_VIEW, Permission.ADMISSIONS_CREATE, Permission.ADMISSIONS_UPDATE,
        Permission.ADMISSIONS_DELETE, Permission.ADMISSIONS_SUBMIT, Permission.ADMISSIONS_REVIEW,
        Permission.ADMISSIONS_APPROVE, Permission.ADMISSIONS_REJECT, Permission.ADMISSIONS_VERIFY_DOCS,
        Permission.ADMISSIONS_DOWNLOAD_DOCS, Permission.ADMISSIONS_VIEW_REPORTS,
        Permission.ATTENDANCE_VIEW,
        Permission.ACADEMICS_VIEW, Permission.ACADEMICS_MANAGE,
        Permission.EXAMS_VIEW,
        Permission.FEES_VIEW, Permission.FEES_COLLECT,
        Permission.STAFF_VIEW,
        Permission.TRANSPORT_VIEW, Permission.TRANSPORT_MANAGE,
        Permission.LIBRARY_VIEW,
        Permission.COMMUNICATION_VIEW, Permission.COMMUNICATION_SEND,
        Permission.REPORTS_VIEW,
        Permission.SETTINGS_VIEW, Permission.SETTINGS_MANAGE,
        Permission.USERS_VIEW, Permission.USERS_MANAGE,
    }),

    Role.TEACHER: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.STUDENTS_VIEW,
        Permission.ATTENDANCE_VIEW, Permission.ATTENDANCE_MARK,
        Permission.ACADEMICS_VIEW,
        Permission.EXAMS_VIEW, Permission.EXAMS_MANAGE,
        Permission.COMMUNICATION_VIEW,
        Permission.REPORTS_VIEW,
    }),

    Role.ACCOUNTANT: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.STUDENTS_VIEW,
        Permission.FEES_VIEW, Permission.FEES_COLLECT, Permission.FEES_REFUND,
        Permission.REPORTS_VIEW, Permission.REPORTS_EXPORT,
        Permission.COMMUNICATION_VIEW,
    }),

    Role.LIBRARIAN: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.STUDENTS_VIEW,
        Permission.LIBRARY_VIEW, Permission.LIBRARY_MANAGE,
        Permission.REPORTS_VIEW,
    }),

    Role.TRANSPORT_MANAGER: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.STUDENTS_VIEW,
        Permission.TRANSPORT_VIEW, Permission.TRANSPORT_MANAGE,
        Permission.REPORTS_VIEW,
    }),

    Role.PARENT: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.ATTENDANCE_VIEW,
        Permission.EXAMS_VIEW,
        Permission.FEES_VIEW,
        Permission.COMMUNICATION_VIEW,
    }),

    Role.STUDENT: frozenset({
        Permission.DASHBOARD_VIEW,
        Permission.ATTENDANCE_VIEW,
        Permission.EXAMS_VIEW,
        Permission.ACADEMICS_VIEW,
        Permission.COMMUNICATION_VIEW,
    }),
}


def get_permissions_for_role(role: Role) -> FrozenSet[Permission]:
    """Return the full permission set for a given role."""
    return ROLE_PERMISSIONS.get(role, frozenset())


def has_permission(role: Role, permission: Permission) -> bool:
    """Check whether a role has the given permission."""
    return permission in get_permissions_for_role(role)
