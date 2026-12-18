





from pydantic import (
    BaseModel,
    Field,
    ConfigDict,
    EmailStr,
    field_validator,
)
from typing import Optional, Literal
from datetime import date, datetime
from decimal import Decimal


# ---------- CONTRACTOR ----------
class ContractorCreate(BaseModel):
    company_name: str = Field(min_length=1, pattern=r"\S")
    contact_person: str
    email: Optional[EmailStr] = None
    phone: str = Field(pattern=r"^[0-9]{10}$")
    address: Optional[str] = None
    specialization: str


class ContractorResponse(BaseModel):
    id: int
    company_name: str
    contact_person: str
    email: Optional[str] = None
    phone: str
    address: Optional[str] = None
    specialization: str
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)



    


# ---------- BOQ ----------

class BOQCreate(BaseModel):
    project_id: int
    item_name: str = Field(min_length=1, pattern=r"\S")
    description: Optional[str] = None
    unit: str = Field(min_length=1, pattern=r"\S")
    quantity: Decimal = Field(gt=0)
    unit_price: Decimal = Field(ge=0)

class BOQResponse(BaseModel):
    id: int
    project_id: int
    item_name: str
    description: Optional[str] = None
    unit: str
    quantity: Decimal
    unit_price: Decimal
    total_cost: Decimal
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- EXPENSE ----------

class ExpenseCreate(BaseModel):
    project_id: int
    category: str = Field(min_length=1, pattern=r"\S")
    description: str = Field(min_length=1, pattern=r"\S")
    amount: Decimal = Field(gt=0)
    expense_date: date
    payment_status: Literal["Paid", "Pending"] = "Paid"
    vendor_name: Optional[str] = None

    @field_validator("expense_date")
    @classmethod
    def validate_expense_date(cls, value: date) -> date:
        if value > date.today():
            raise ValueError("Expense date cannot be in the future")
        return value

class ExpenseResponse(BaseModel):
    id: int
    project_id: int
    category: str
    description: str
    amount: Decimal
    expense_date: date
    payment_status: str
    vendor_name: Optional[str] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# ---------- TENDER ----------
class TenderCreate(BaseModel):
    project_id: int
    title: str = Field(min_length=1, pattern=r"\S")
    description: Optional[str] = None
    estimated_cost: Decimal = Field(gt=0)
    submission_deadline: date
    status: Literal["Open"] = "Open"

class TenderResponse(BaseModel):
    id: int
    project_id: int
    title: str
    description: Optional[str]
    estimated_cost: Decimal
    submission_deadline: date
    status: str
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- TENDER APPLICATION ----------

class TenderApplicationCreate(BaseModel):
    tender_id: int
    contractor_id: int
    quoted_amount: Decimal = Field(gt=0)
    proposal: Optional[str] = None


class TenderApplicationResponse(BaseModel):
    id: int
    tender_id: int
    contractor_id: int
    quoted_amount: Decimal
    proposal: Optional[str]
    status: str
    submitted_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ---------- CONTRACT ----------

class ContractCreate(BaseModel):
    project_id: int
    contractor_id: int
    tender_id: Optional[int] = None
    contract_number: str
    contract_value: Decimal = Field(gt=0)
    start_date: date
    end_date: date
    terms: Optional[str] = None
    status: str = "Active"


class ContractResponse(ContractCreate):
    id: int
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class TenderApplicationDecision(BaseModel):
    status: Literal["Approved", "Rejected"]

class ContractGenerate(BaseModel):
    application_id: int
    start_date: date
    end_date: date
    terms: Optional[str] = None