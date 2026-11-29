"""Pydantic schemas for School Settings & Academic Sessions."""

from typing import Optional, List
from pydantic import BaseModel, Field


class AcademicSessionBase(BaseModel):
    name: str = Field(..., min_length=4, max_length=50)  # e.g. "2025-26"
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_current: bool = False


class AcademicSessionCreate(AcademicSessionBase):
    pass


class AcademicSessionOut(AcademicSessionBase):
    id: int
    school_id: int

    model_config = {"from_attributes": True}


class SchoolSettingsUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=2, max_length=255)
    code: Optional[str] = Field(None, max_length=50)
    logo_text: Optional[str] = Field(None, max_length=10)
    logo_url: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    affiliation: Optional[str] = None
    current_session: Optional[str] = None  # Helper to switch current session directly


class SchoolSettingsOut(BaseModel):
    id: int
    name: str
    code: Optional[str] = "DL-004"
    logo_text: Optional[str] = "SR"
    logo_url: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    affiliation: Optional[str] = "CBSE Affiliated"
    current_session: str
    available_sessions: List[AcademicSessionOut] = []

    model_config = {"from_attributes": True}
