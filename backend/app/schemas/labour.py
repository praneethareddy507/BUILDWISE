# TODO: Implement this module.

from datetime import date, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, Field, ConfigDict


class LabourerCreate(BaseModel):
    full_name: str = Field(min_length=3, max_length=100)
    phone: str = Field(min_length=10, max_length=15)
    skill: str
    daily_wage: Decimal = Field(gt=0)
    project_id: int


class LabourerResponse(BaseModel):
    id: int
    full_name: str
    phone: str
    skill: str
    daily_wage: Decimal
    project_id: int
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class AttendanceCreate(BaseModel):
    labourer_id: int
    attendance_date: date
    status: str
    remarks: Optional[str] = None


class AttendanceResponse(BaseModel):
    id: int
    labourer_id: int
    attendance_date: date
    status: str
    check_in: Optional[datetime]
    check_out: Optional[datetime]
    remarks: Optional[str]

    model_config = ConfigDict(from_attributes=True)


class PaymentCreate(BaseModel):
    labourer_id: int
    project_id: int
    payment_date: date
    total_amount: Decimal = Field(gt=0)
    paid_amount: Decimal = Field(ge=0, default=0)
    payment_method: Optional[str] = None
    remarks: Optional[str] = None


class PaymentResponse(BaseModel):
    id: int
    labourer_id: int
    project_id: int
    payment_date: date
    total_amount: Decimal
    paid_amount: Decimal
    pending_amount: Decimal
    status: str
    payment_method: Optional[str]
    remarks: Optional[str]
    created_at: datetime

    period_start: Optional[date] = None
    period_end: Optional[date] = None

    model_config = ConfigDict(from_attributes=True)
    
class PaymentUpdate(BaseModel):
    additional_amount: Decimal = Field(
        gt=0,
        max_digits=12,
        decimal_places=2
    )
    payment_method: Optional[str] = None
    remarks: Optional[str] = None

class WageCalculationRequest(BaseModel):
    labourer_id: int
    start_date: date
    end_date: date

class PaymentGenerate(BaseModel):
    labourer_id: int
    start_date: date
    end_date: date

    paid_amount: Decimal = Field(
        default=Decimal("0"),
        ge=0,
        max_digits=12,
        decimal_places=2
    )

    payment_method: Optional[str] = Field(
        default=None, max_length=30
    )
    remarks: Optional[str] = Field(
        default=None, max_length=255
    )