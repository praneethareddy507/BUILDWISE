from datetime import date
from decimal import Decimal
from fastapi import Query

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.session import get_db
from app.models import LabourPayment
from app.models.project import Project
from app.models.contractor import Contractor
from app.models.boq import BOQItem
from app.models.expense import Expense
from app.models.tender import Tender, TenderApplication
from app.models.contract import Contract
from uuid import uuid4

from app.schemas.construction import (
    ContractorCreate, ContractorResponse,
    BOQCreate, BOQResponse,
    ExpenseCreate, ExpenseResponse,
    TenderCreate, TenderResponse,
    TenderApplicationCreate, TenderApplicationResponse,
    ContractCreate, ContractResponse,
    TenderApplicationDecision,
    ContractGenerate,
)

from app.core.permissions import (
    require_roles,
    ADMIN,
    PROJECT_MANAGER,
    SITE_ENGINEER,
    CONTRACTOR
)

router = APIRouter(tags=["Construction Management"])


def check_project(db, project_id):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    return project  


# ---------- CONTRACTORS ----------

@router.post(
    "/contractors",
    response_model=ContractorResponse,
    status_code=201,
    dependencies=[Depends(require_roles(ADMIN, PROJECT_MANAGER))]
)
def create_contractor(
    data: ContractorCreate,
    db: Session = Depends(get_db)
):
    if data.email is not None:
        existing = db.query(Contractor).filter(
            Contractor.email == data.email
        ).first()
        if existing:
            raise HTTPException(status_code=409, detail="Contractor email already exists")

    contractor = Contractor(**data.model_dump())
    db.add(contractor)
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Contractor violates a database constraint")
    db.refresh(contractor)
    return contractor


@router.get(
    "/contractors",
    response_model=list[ContractorResponse],
    dependencies=[Depends(require_roles(ADMIN, PROJECT_MANAGER))]
)
def get_contractors(db: Session = Depends(get_db)):
    return db.query(Contractor).all()


# ---------- BOQ ----------

@router.post(
    "/boq",
    response_model=BOQResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(
            ADMIN, PROJECT_MANAGER, SITE_ENGINEER
        ))
    ]
)
def create_boq(
    data: BOQCreate,
    db: Session = Depends(get_db)
):
    check_project(db, data.project_id)

    total = data.quantity * data.unit_price

    item = BOQItem(
        **data.model_dump(),
        total_cost=total
    )

    db.add(item)
    db.commit()
    db.refresh(item)

    return item


@router.get(
    "/boq",
    response_model=list[BOQResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN, PROJECT_MANAGER, SITE_ENGINEER
        ))
    ]
)
def get_boq(
    project_id: int | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(BOQItem)

    if project_id is not None:
        query = query.filter(
            BOQItem.project_id == project_id
        )

    return query.all()   


# ---------- EXPENSES ----------

@router.post(
    "/expenses",
    response_model=ExpenseResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(
            ADMIN, PROJECT_MANAGER, SITE_ENGINEER
        ))
    ]
)
def create_expense(
    data: ExpenseCreate,
    db: Session = Depends(get_db)
):
    check_project(db, data.project_id)

    expense = Expense(**data.model_dump())

    db.add(expense)
    db.commit()
    db.refresh(expense)

    return expense


@router.get(
    "/expenses",
    response_model=list[ExpenseResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER
        ))
    ]
)
def get_expenses(
    project_id: int | None = None,
    category: str | None = None,
    payment_status: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Expense)

    if project_id is not None:
        query = query.filter(
            Expense.project_id == project_id
        )

    if category:
        query = query.filter(
            Expense.category == category
        )

    if payment_status:
        query = query.filter(
            Expense.payment_status == payment_status
        )

    return query.order_by(
        Expense.id.desc()
    ).offset(skip).limit(limit).all()


# ---------- TENDERS ----------

@router.post(
    "/tenders",
    response_model=TenderResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def create_tender(
    data: TenderCreate,
    db: Session = Depends(get_db)
):
    check_project(db, data.project_id)

    if data.submission_deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Submission deadline cannot be in the past"
        )

    tender = Tender(**data.model_dump())

    db.add(tender)
    db.commit()
    db.refresh(tender)

    return tender


@router.get(
    "/tenders",
    response_model=list[TenderResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            CONTRACTOR
        ))
    ]
)
def get_tenders(db: Session = Depends(get_db)):
    return db.query(Tender).all()


# ---------- TENDER APPLICATIONS ----------

@router.post(
    "/tender-applications",
    response_model=TenderApplicationResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def apply_tender(
    data: TenderApplicationCreate,
    db: Session = Depends(get_db)
):
    tender = db.query(Tender).filter(
        Tender.id == data.tender_id
    ).with_for_update().first()

    if not tender:
        raise HTTPException(
            status_code=404,
            detail="Tender not found"
        )

    if tender.status != "Open":
        raise HTTPException(
            status_code=400,
            detail="Tender is not open for applications"
        )

    if tender.submission_deadline < date.today():
        raise HTTPException(
            status_code=400,
            detail="Tender submission deadline has passed"
        )

    contractor = db.query(Contractor).filter(
        Contractor.id == data.contractor_id
    ).first()

    if not contractor:
        raise HTTPException(
            status_code=404,
            detail="Contractor not found"
        )

    if not contractor.is_active:
        raise HTTPException(
            status_code=400,
            detail="Contractor is inactive"
        )

    existing = db.query(TenderApplication).filter(
        TenderApplication.tender_id == data.tender_id,
        TenderApplication.contractor_id == data.contractor_id
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Contractor has already applied for this tender"
        )

    application = TenderApplication(**data.model_dump())

    db.add(application)
    db.commit()
    db.refresh(application)

    return application


@router.get(
    "/tender-applications",
    response_model=list[TenderApplicationResponse],
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def get_tender_applications(
    db: Session = Depends(get_db)
):
    return db.query(TenderApplication).all()


# ---------- CONTRACTS ----------
@router.post(
    "/contracts",
    response_model=ContractResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def create_contract(
    data: ContractCreate,
    db: Session = Depends(get_db)
):
    # Prevent bypassing tender approval
    if data.tender_id is not None:
        raise HTTPException(
            status_code=400,
            detail="Use /contracts/generate for tender-based contracts"
        )

    check_project(db, data.project_id)

    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=400,
            detail="Contract end date cannot be before start date"
        )

    contractor = db.query(Contractor).filter(
        Contractor.id == data.contractor_id
    ).first()

    if not contractor:
        raise HTTPException(
            status_code=404,
            detail="Contractor not found"
        )

    if not contractor.is_active:
        raise HTTPException(
            status_code=400,
            detail="Contractor is inactive"
        )

    existing = db.query(Contract).filter(
        Contract.contract_number == data.contract_number
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Contract number already exists"
        )

    contract = Contract(**data.model_dump())

    db.add(contract)

    try:
        db.commit()

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Contract violates a database constraint"
        )

    db.refresh(contract)

    return contract


@router.get(
    "/contracts",
    response_model=list[ContractResponse],
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def get_contracts(db: Session = Depends(get_db)):
    return db.query(Contract).all()


# ---------- PROJECT FINANCIAL SUMMARY ----------

@router.get(
    "/projects/{project_id}/financial-summary",
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def financial_summary(
    project_id: int,
    db: Session = Depends(get_db)
):
    project = check_project(db, project_id)
    budget = Decimal(str(project.estimated_budget))

    def sum_amount(model, column, *filters):
        value = db.query(func.coalesce(func.sum(column), 0)).filter(
            model.project_id == project_id, *filters
        ).scalar()
        return Decimal(str(value))

    total_expenses = sum_amount(Expense, Expense.amount)
    total_boq = sum_amount(BOQItem, BOQItem.total_cost)
    total_labour_cost = sum_amount(LabourPayment, LabourPayment.total_amount)
    total_labour_paid = sum_amount(LabourPayment, LabourPayment.paid_amount)
    total_labour_pending = sum_amount(LabourPayment, LabourPayment.pending_amount)
    total_contract_value = sum_amount(
        Contract, Contract.contract_value, Contract.status == "Active"
    )

    total_project_cost = total_expenses + total_labour_cost
    remaining_budget = budget - total_project_cost
    utilization = total_project_cost / budget * 100 if budget > 0 else Decimal("0")
    budget_utilization = utilization.quantize(Decimal("0.01"))

    if total_project_cost > budget:
        budget_status = "Over Budget"
    elif total_project_cost == budget:
        budget_status = "Budget Exhausted"
    elif utilization >= 80:
        budget_status = "Approaching Budget Limit"
    else:
        budget_status = "Within Budget"

    return {
        "project_id": project.id,
        "project_name": project.name,
        "estimated_budget": budget,
        "total_boq_estimate": total_boq,
        "total_expenses": total_expenses,
        "total_labour_cost": total_labour_cost,
        "total_labour_paid": total_labour_paid,
        "total_labour_pending": total_labour_pending,
        "total_contract_value": total_contract_value,
        "total_project_cost": total_project_cost,
        "remaining_budget": remaining_budget,
        "budget_utilization_percentage": budget_utilization,
        "budget_status": budget_status,
    }


# ---------- TENDER APPROVAL AND REJECTION ----------
  
@router.patch(
    "/tender-applications/{application_id}/decision",
    response_model=TenderApplicationResponse,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def decide_tender_application(
    application_id: int,
    data: TenderApplicationDecision,
    db: Session = Depends(get_db)
):
    application = db.query(TenderApplication).filter(
        TenderApplication.id == application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Tender application not found"
        )   

    tender = db.query(Tender).filter(
        Tender.id == application.tender_id
    ).with_for_update().first()

    if not tender:
        raise HTTPException(
            status_code=404,
            detail="Tender not found"
        )

    db.refresh(application)

    if application.status != "Submitted":
        raise HTTPException(
            status_code=400,
            detail="Application has already been reviewed"
        )

    if tender.status != "Open":
        raise HTTPException(
            status_code=400,
            detail="Tender is not open for selection"
        )

    if data.status == "Approved": 

        contractor = db.query(Contractor).filter(
            Contractor.id == application.contractor_id
        ).first()

        if not contractor or not contractor.is_active:
            raise HTTPException(
                status_code=400,
                detail="Contractor is unavailable or inactive"
            )

        approved_application = db.query(
            TenderApplication
        ).filter(
            TenderApplication.tender_id == tender.id,
            TenderApplication.status == "Approved"
        ).first()

        if approved_application:
            raise HTTPException(
                status_code=409,
                detail="Tender already has an approved application"
            )

        application.status = "Approved"
        tender.status = "Awarded"

        other_applications = db.query(
            TenderApplication
        ).filter(
            TenderApplication.tender_id == tender.id,
            TenderApplication.id != application.id,
            TenderApplication.status == "Submitted"
        ).all()

        for other in other_applications:
            other.status = "Rejected"

    else:
        application.status = "Rejected"

    db.commit()
    db.refresh(application)

    return application

# ---------- AUTOMATIC CONTRACT GENERATION ----------

@router.post(
    "/contracts/generate",
    response_model=ContractResponse,
    status_code=201,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def generate_contract(
    data: ContractGenerate,
    db: Session = Depends(get_db)
):
    if data.end_date < data.start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )

    application = db.query(TenderApplication).filter(
        TenderApplication.id == data.application_id
    ).first()

    if not application:
        raise HTTPException(
            status_code=404,
            detail="Tender application not found"
        )

    tender = db.query(Tender).filter(
        Tender.id == application.tender_id
    ).with_for_update().first()

    if not tender:
        raise HTTPException(
            status_code=404,
            detail="Tender not found"
        )

    db.refresh(application)

    if application.status != "Approved":
        raise HTTPException(
            status_code=400,
            detail="Only approved applications can generate contracts"
        )

    if tender.status != "Awarded":
        raise HTTPException(
            status_code=400,
            detail="Tender has not been awarded"
        )

    existing_contract = db.query(Contract).filter(
        Contract.tender_id == tender.id
    ).first()

    if existing_contract:
        raise HTTPException(
            status_code=409,
            detail="Contract already exists for this tender"
        )

    contractor = db.query(Contractor).filter(
        Contractor.id == application.contractor_id
    ).first()

    if not contractor or not contractor.is_active:
        raise HTTPException(
            status_code=400,
            detail="Contractor is unavailable or inactive"
        )

    check_project(db, tender.project_id)

    contract_number = (
        f"BW-CON-{date.today().year}-"
        f"{uuid4().hex[:12].upper()}"
    )

    contract = Contract(
        project_id=tender.project_id,
        contractor_id=application.contractor_id,
        tender_id=tender.id,
        contract_number=contract_number,
        contract_value=application.quoted_amount,
        start_date=data.start_date,
        end_date=data.end_date,
        terms=data.terms,
        status="Active"
    )

    db.add(contract)

    try:
        db.commit()
        db.refresh(contract)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to create contract due to a database constraint"
        )

    return contract
