
from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database.session import get_db

from app.models import (
    Project,
    Labourer,
    Attendance,
    LabourPayment,
    Contractor,
    BOQItem,
    Expense,
    Tender,
    TenderApplication,
    Contract,
)

from app.core.permissions import (
    require_roles,
    ADMIN,
    PROJECT_MANAGER,
)

router = APIRouter(
    prefix="/dashboard",
    tags=["Dashboard & Reports"],
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)


# ---------- HELPER FUNCTION ----------

def get_total(db, column, *filters):
    result = db.query(
        func.coalesce(func.sum(column), 0)
    ).filter(*filters).scalar()

    return Decimal(str(result))


# ---------- DASHBOARD SUMMARY ----------

@router.get("/summary")
def dashboard_summary(
    db: Session = Depends(get_db)
):
    today = date.today()

    total_projects = db.query(Project).count()

    active_projects = db.query(Project).filter(
        Project.status == "Active"
    ).count()

    completed_projects = db.query(Project).filter(
        Project.status == "Completed"
    ).count()

    planning_projects = db.query(Project).filter(
        Project.status == "Planning"
    ).count()

    total_labourers = db.query(Labourer).count()

    active_labourers = db.query(Labourer).filter(
        Labourer.is_active.is_(True)
    ).count()

    present_today = db.query(Attendance).filter(
        Attendance.attendance_date == today,
        Attendance.status == "Present"
    ).count()

    absent_today = db.query(Attendance).filter(
        Attendance.attendance_date == today,
        Attendance.status == "Absent"
    ).count()

    half_day_today = db.query(Attendance).filter(
        Attendance.attendance_date == today,
        Attendance.status == "Half Day"
    ).count()

    total_contractors = db.query(Contractor).count()

    total_tenders = db.query(Tender).count()

    open_tenders = db.query(Tender).filter(
        Tender.status == "Open",
        Tender.submission_deadline >= today
    ).count()

    awarded_tenders = db.query(Tender).filter(
        Tender.status == "Awarded"
    ).count()

    total_contracts = db.query(Contract).count()

    active_contracts = db.query(Contract).filter(
        Contract.status == "Active"
    ).count()

    total_budget = get_total(
        db, Project.estimated_budget
    )

    total_expenses = get_total(
        db, Expense.amount
    )

    total_boq = get_total(
        db, BOQItem.total_cost
    )

    total_labour_cost = get_total(
        db, LabourPayment.total_amount
    )

    total_labour_paid = get_total(
        db, LabourPayment.paid_amount
    )

    total_labour_pending = get_total(
        db, LabourPayment.pending_amount
    )

    total_contract_value = get_total(
        db,
        Contract.contract_value,
        Contract.status == "Active"
    )

    total_project_cost = (
        total_expenses + total_labour_cost
    )

    remaining_budget = (
        total_budget - total_project_cost
    )

    return {
        "date": today,

        "projects": {
            "total": total_projects,
            "active": active_projects,
            "completed": completed_projects,
            "planning": planning_projects
        },

        "labour": {
            "total_labourers": total_labourers,
            "active_labourers": active_labourers,
            "present_today": present_today,
            "absent_today": absent_today,
            "half_day_today": half_day_today
        },

        "contractors": {
            "total": total_contractors
        },

        "tenders": {
            "total": total_tenders,
            "open": open_tenders,
            "awarded": awarded_tenders
        },

        "contracts": {
            "total": total_contracts,
            "active": active_contracts
        },

        "financial_summary": {
            "total_budget": total_budget,
            "total_expenses": total_expenses,
            "total_boq_estimate": total_boq,
            "total_labour_cost": total_labour_cost,
            "total_labour_paid": total_labour_paid,
            "total_labour_pending": total_labour_pending,
            "total_contract_value": total_contract_value,
            "total_project_cost": total_project_cost,
            "remaining_budget": remaining_budget
        }
    }


# ---------- INDIVIDUAL PROJECT REPORT ----------

@router.get("/project-report/{project_id}")
def project_report(
    project_id: int,
    db: Session = Depends(get_db)
):
    project = db.query(Project).filter(
        Project.id == project_id
    ).first()

    if not project:
        raise HTTPException(
            status_code=404,
            detail="Project not found"
        )

    labour_count = db.query(Labourer).filter(
        Labourer.project_id == project_id
    ).count()

    attendance_count = db.query(Attendance).join(
        Labourer,
        Attendance.labourer_id == Labourer.id
    ).filter(
        Labourer.project_id == project_id
    ).count()

    total_tenders = db.query(Tender).filter(
        Tender.project_id == project_id
    ).count()

    total_contracts = db.query(Contract).filter(
        Contract.project_id == project_id
    ).count()

    budget = Decimal(str(project.estimated_budget))

    expenses = get_total(
        db,
        Expense.amount,
        Expense.project_id == project_id
    )

    boq_estimate = get_total(
        db,
        BOQItem.total_cost,
        BOQItem.project_id == project_id
    )

    labour_cost = get_total(
        db,
        LabourPayment.total_amount,
        LabourPayment.project_id == project_id
    )

    labour_paid = get_total(
        db,
        LabourPayment.paid_amount,
        LabourPayment.project_id == project_id
    )

    labour_pending = get_total(
        db,
        LabourPayment.pending_amount,
        LabourPayment.project_id == project_id
    )

    total_cost = expenses + labour_cost

    remaining_budget = budget - total_cost

    utilization = (
        (total_cost / budget) * 100
    ).quantize(Decimal("0.01")) if budget > 0 else Decimal("0.00")

    if total_cost > budget:
        budget_status = "Over Budget"
    elif total_cost == budget:
        budget_status = "Budget Exhausted"
    elif budget > 0 and total_cost >= budget * Decimal("0.80"):
        budget_status = "Approaching Budget Limit"
    else:
        budget_status = "Within Budget"

    return {
        "project_id": project.id,
        "project_name": project.name,
        "location": project.location,
        "status": project.status,
        "start_date": project.start_date,
        "end_date": project.end_date,

        "labour_summary": {
            "total_labourers": labour_count,
            "attendance_records": attendance_count
        },

        "construction_summary": {
            "total_tenders": total_tenders,
            "total_contracts": total_contracts
        },

        "financial_summary": {
            "estimated_budget": budget,
            "total_expenses": expenses,
            "total_boq_estimate": boq_estimate,
            "total_labour_cost": labour_cost,
            "total_labour_paid": labour_paid,
            "total_labour_pending": labour_pending,
            "total_project_cost": total_cost,
            "remaining_budget": remaining_budget,
            "budget_utilization_percentage": utilization,
            "budget_status": budget_status
        }
    }


# ---------- PROJECT STATUS ANALYTICS ----------

@router.get("/project-status")
def project_status_analytics(
    db: Session = Depends(get_db)
):
    records = db.query(
        Project.status,
        func.count(Project.id)
    ).group_by(Project.status).all()

    return [
        {
            "status": project_status,
            "count": count
        }
        for project_status, count in records
    ]


# ---------- TENDER APPLICATION ANALYTICS ----------

@router.get("/tender-analytics")
def tender_analytics(
    db: Session = Depends(get_db)
):
    records = db.query(
        TenderApplication.status,
        func.count(TenderApplication.id)
    ).group_by(TenderApplication.status).all()

    return [
        {
            "status": application_status,
            "count": count
        }
        for application_status, count in records
    ]


# ---------- EXPENSE CATEGORY ANALYTICS ----------

@router.get("/expense-analytics")
def expense_analytics(
    project_id: int | None = None,
    db: Session = Depends(get_db)
):
    query = db.query(
        Expense.category,
        func.sum(Expense.amount)
    )

    if project_id is not None:
        project = db.query(Project).filter(
            Project.id == project_id
        ).first()

        if not project:
            raise HTTPException(
                status_code=404,
                detail="Project not found"
            )

        query = query.filter(
            Expense.project_id == project_id
        )

    records = query.group_by(
        Expense.category
    ).all()

    return [
        {
            "category": category,
            "total_amount": amount
        }
        for category, amount in records
    ]