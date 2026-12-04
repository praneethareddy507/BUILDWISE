
from decimal import Decimal
from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.session import get_db
from app.models.project import Project
from app.models.labourer import Labourer
from app.models.attendance import Attendance
from app.models.labour_payment import LabourPayment
from fastapi import Query
from sqlalchemy import or_

from app.schemas.labour import (
    LabourerCreate,
    LabourerResponse,
    AttendanceCreate,
    AttendanceResponse,
    PaymentCreate,
    PaymentResponse,
    PaymentUpdate,
    WageCalculationRequest,
    PaymentGenerate,
)
from app.core.permissions import (
    require_roles,
    ADMIN,
    PROJECT_MANAGER,
    SITE_ENGINEER,
    LABOUR_MANAGER
)

router = APIRouter(tags=["Labour Management"])


# ---------------- LABOURERS ----------------

@router.post(
    "/labourers",
    response_model=LabourerResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def add_labourer(
    data: LabourerCreate,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(
        Project.id == data.project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    existing = db.query(Labourer).filter(
        Labourer.phone == data.phone
    ).first()

    if existing:
        raise HTTPException(
            status_code=400,
            detail="Phone already registered"
        )

    labourer = Labourer(**data.model_dump())

    db.add(labourer)
    db.commit()
    db.refresh(labourer)

    return labourer


@router.get(
    "/labourers",
    response_model=list[LabourerResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            LABOUR_MANAGER
        ))
    ]
)
def get_labourers(
    search: str | None = None,
    project_id: int | None = None,
    is_active: bool | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Labourer)

    if search:
        query = query.filter(
            or_(
                Labourer.full_name.ilike(f"%{search}%"),
                Labourer.skill.ilike(f"%{search}%"),
                Labourer.phone.ilike(f"%{search}%")
            )
        )

    if project_id is not None:
        query = query.filter(
            Labourer.project_id == project_id
        )

    if is_active is not None:
        query = query.filter(
            Labourer.is_active == is_active
        )

    return query.order_by(
        Labourer.id.desc()
    ).offset(skip).limit(limit).all()


@router.get(
    "/labourers/{labourer_id}",
    response_model=LabourerResponse,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            LABOUR_MANAGER
        ))
    ]
)
def get_labourer(
    labourer_id: int,
    db: Session = Depends(get_db)
):
    labourer = db.query(Labourer).filter(
        Labourer.id == labourer_id
    ).first()

    if not labourer:
        raise HTTPException(
            status_code=404,
            detail="Labourer not found"
        )

    return labourer


# ---------------- ATTENDANCE ----------------

@router.post(
    "/attendance",
    response_model=AttendanceResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            LABOUR_MANAGER
        ))
    ]
)
def mark_attendance(
    data: AttendanceCreate,
    db: Session = Depends(get_db)
):
    labourer = db.query(Labourer).filter(
        Labourer.id == data.labourer_id
    ).first()

    if not labourer:
        raise HTTPException(
            status_code=404,
            detail="Labourer not found"
        )

    if not labourer.is_active:
        raise HTTPException(
            status_code=400,
            detail="Labourer is inactive"
        )

    if data.status not in ["Present", "Absent", "Half Day"]:
        raise HTTPException(
            status_code=400,
            detail="Status must be Present, Absent, or Half Day"
        )

    attendance = Attendance(**data.model_dump())

    db.add(attendance)

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=400,
            detail="Attendance already recorded for this labourer on this date"
        )

    db.refresh(attendance)

    return attendance


@router.get(
    "/attendance",
    response_model=list[AttendanceResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            LABOUR_MANAGER
        ))
    ]
)
def get_attendance(
    attendance_date: date | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(Attendance)

    if attendance_date is not None:
        query = query.filter(
            Attendance.attendance_date == attendance_date
        )

    return query.order_by(
        Attendance.attendance_date.desc()
    ).all()


# ---------------- PAYMENTS ----------------

@router.post(
    "/payments",
    response_model=PaymentResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def create_payment(
    data: PaymentCreate,
    db: Session = Depends(get_db)
):
    labourer = db.query(Labourer).filter(
        Labourer.id == data.labourer_id
    ).first()

    if not labourer:
        raise HTTPException(
            status_code=404,
            detail="Labourer not found"
        )

    if labourer.project_id != data.project_id:
        raise HTTPException(
            status_code=400,
            detail="Labourer does not belong to this project"
        )

    if data.paid_amount > data.total_amount:
        raise HTTPException(
            status_code=400,
            detail="Paid amount cannot exceed total amount"
        )

    pending = data.total_amount - data.paid_amount

    if pending == Decimal("0"):
        payment_status = "Paid"

    elif data.paid_amount > Decimal("0"):
        payment_status = "Partially Paid"

    else:
        payment_status = "Pending"

    payment = LabourPayment(
        **data.model_dump(),
        pending_amount=pending,
        status=payment_status
    )

    db.add(payment)
    db.commit()
    db.refresh(payment)

    return payment


@router.get(
    "/payments",
    response_model=list[PaymentResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def get_payments(db: Session = Depends(get_db)):

    return db.query(LabourPayment).order_by(
        LabourPayment.payment_date.desc()
    ).all()


@router.get(
    "/payments/{payment_id}",
    response_model=PaymentResponse,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def get_payment(
    payment_id: int,
    db: Session = Depends(get_db)
):
    payment = db.query(LabourPayment).filter(
        LabourPayment.id == payment_id
    ).first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Payment not found"
        )

    return payment
# ---------------- UPDATE PAYMENT ----------------

@router.patch(
    "/payments/{payment_id}",
    response_model=PaymentResponse,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def update_payment(
    payment_id: int,
    data: PaymentUpdate,
    db: Session = Depends(get_db)
):
    payment = db.query(LabourPayment).filter(
        LabourPayment.id == payment_id
    ).with_for_update().first()

    if not payment:
        raise HTTPException(
            status_code=404,
            detail="Payment not found"
        )

    if payment.pending_amount == Decimal("0"):
        raise HTTPException(
            status_code=400,
            detail="Payment is already fully paid"
        )

    if data.additional_amount > payment.pending_amount:
        raise HTTPException(
            status_code=400,
            detail="Amount cannot exceed pending balance"
        )

    payment.paid_amount += data.additional_amount

    payment.pending_amount = (
        payment.total_amount - payment.paid_amount
    )

    if payment.pending_amount == Decimal("0"):
        payment.status = "Paid"
    else:
        payment.status = "Partially Paid"

    if data.payment_method is not None:
        payment.payment_method = data.payment_method

    if data.remarks is not None:
        payment.remarks = data.remarks

    db.commit()
    db.refresh(payment)

    return payment
# ---------------- WAGE CALCULATION ----------------

@router.post(
    "/wages/calculate",
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def calculate_wages(
    data: WageCalculationRequest,
    db: Session = Depends(get_db)
):
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )

    if data.end_date > date.today():
        raise HTTPException(
            status_code=400,
            detail="Cannot calculate wages for future dates"
        )

    labourer = db.query(Labourer).filter(
        Labourer.id == data.labourer_id
    ).first()

    if not labourer:
        raise HTTPException(
            status_code=404,
            detail="Labourer not found"
        )

    records = db.query(Attendance).filter(
        Attendance.labourer_id == data.labourer_id,
        Attendance.attendance_date >= data.start_date,
        Attendance.attendance_date <= data.end_date
    ).all()

    if not records:
        raise HTTPException(
            status_code=404,
            detail="No attendance records found for this period"
        )

    present_days = 0
    half_days = 0
    absent_days = 0

    for record in records:

        if record.status == "Present":
            present_days += 1

        elif record.status == "Half Day":
            half_days += 1

        elif record.status == "Absent":
            absent_days += 1

    daily_wage = Decimal(str(labourer.daily_wage))

    full_day_amount = daily_wage * present_days

    half_day_amount = (
        daily_wage * Decimal("0.5") * half_days
    )

    total_wages = (
        full_day_amount + half_day_amount
    ).quantize(Decimal("0.01"))

    return {
        "labourer_id": labourer.id,
        "labourer_name": labourer.full_name,
        "project_id": labourer.project_id,
        "start_date": data.start_date,
        "end_date": data.end_date,
        "daily_wage": daily_wage,
        "total_attendance_records": len(records),
        "present_days": present_days,
        "half_days": half_days,
        "absent_days": absent_days,
        "full_day_amount": full_day_amount,
        "half_day_amount": half_day_amount,
        "total_wages": total_wages
    }

# ---------------- AUTOMATIC PAYMENT GENERATION ----------------

@router.post(
    "/payments/generate",
    response_model=PaymentResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            LABOUR_MANAGER
        ))
    ]
)
def generate_payment(
    data: PaymentGenerate,
    db: Session = Depends(get_db)
):
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )

    if data.end_date > date.today():
        raise HTTPException(
            status_code=400,
            detail="Future payment periods are not allowed"
        )

    labourer = db.query(Labourer).filter(
        Labourer.id == data.labourer_id
    ).with_for_update().first()

    if not labourer:
        raise HTTPException(
            status_code=404,
            detail="Labourer not found"
        )

    existing_payment = db.query(LabourPayment).filter(
        LabourPayment.labourer_id == data.labourer_id,
        LabourPayment.period_start <= data.end_date,
        LabourPayment.period_end >= data.start_date
    ).first()

    if existing_payment:
        raise HTTPException(
            status_code=409,
            detail="Payment already generated for an overlapping period"
        )

    manual_payment = db.query(LabourPayment).filter(
        LabourPayment.labourer_id == data.labourer_id,
        LabourPayment.period_start.is_(None)
    ).first()

    if manual_payment:
        raise HTTPException(
            status_code=409,
            detail="Existing manual payments must be reconciled before generating wages"
        )

    wage_data = calculate_wages(
        WageCalculationRequest(
            labourer_id=data.labourer_id,
            start_date=data.start_date,
            end_date=data.end_date
        ),
        db
    )

    total_amount = wage_data["total_wages"]

    if total_amount <= Decimal("0"):
        raise HTTPException(
            status_code=400,
            detail="No payable wages for this period"
        )

    if total_amount > Decimal("9999999999.99"):
        raise HTTPException(
            status_code=400,
            detail="Total wages exceed the supported payment amount"
        )

    if data.paid_amount > total_amount:
        raise HTTPException(
            status_code=400,
            detail="Paid amount cannot exceed total wages"
        )

    pending_amount = total_amount - data.paid_amount

    if pending_amount == Decimal("0"):
        payment_status = "Paid"

    elif data.paid_amount > Decimal("0"):
        payment_status = "Partially Paid"

    else:
        payment_status = "Pending"

    payment = LabourPayment(
        labourer_id=labourer.id,
        project_id=labourer.project_id,
        payment_date=date.today(),
        period_start=data.start_date,
        period_end=data.end_date,
        total_amount=total_amount,
        paid_amount=data.paid_amount,
        pending_amount=pending_amount,
        status=payment_status,
        payment_method=data.payment_method,
        remarks=data.remarks
    )

    db.add(payment)

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Payment violates a database constraint"
        )

    db.refresh(payment)

    return payment