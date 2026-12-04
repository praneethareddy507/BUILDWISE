from datetime import date
from decimal import Decimal
from fastapi import HTTPException


def validate_date_range(
    start_date: date,
    end_date: date | None
):
    if end_date is not None and end_date < start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )


def validate_positive_amount(amount: Decimal):
    if amount <= 0:
        raise HTTPException(
            status_code=400,
            detail="Amount must be greater than zero"
        )


def validate_payment(
    total_amount: Decimal,
    paid_amount: Decimal
):
    if total_amount <= 0:
        raise HTTPException(
            status_code=400,
            detail="Total amount must be greater than zero"
        )

    if paid_amount < 0:
        raise HTTPException(
            status_code=400,
            detail="Paid amount cannot be negative"
        )

    if paid_amount > total_amount:
        raise HTTPException(
            status_code=400,
            detail="Paid amount cannot exceed total amount"
        )


def validate_status(
    value: str,
    allowed_statuses: list[str]
):
    if value not in allowed_statuses:
        raise HTTPException(
            status_code=400,
            detail=f"Allowed statuses: {', '.join(allowed_statuses)}"
        )


def validate_past_or_current_date(value: date):
    if value > date.today():
        raise HTTPException(
            status_code=400,
            detail="Future dates are not allowed"
        )