# TODO: Implement this module.

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class ProjectCreate(BaseModel):
    name: str = Field(min_length=3, max_length=150)
    description: Optional[str] = None
    location: str = Field(min_length=2, max_length=200)
    start_date: date
    end_date: Optional[date] = None
    estimated_budget: Decimal = Field(gt=0)
    status: str = "Planning"


class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    location: Optional[str] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    estimated_budget: Optional[Decimal] = None
    status: Optional[str] = None


class ProjectResponse(BaseModel):
    id: int
    name: str
    description: Optional[str]
    location: str
    start_date: date
    end_date: Optional[date]
    estimated_budget: Decimal
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
