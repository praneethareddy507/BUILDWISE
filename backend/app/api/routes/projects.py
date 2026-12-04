
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.validators import validate_date_range
from fastapi import Query
from sqlalchemy import or_

from app.database.session import get_db
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse

from app.core.permissions import (
    require_roles,
    ADMIN,
    PROJECT_MANAGER,
    SITE_ENGINEER,
    LABOUR_MANAGER,
    CONTRACTOR
)

router = APIRouter(prefix="/projects", tags=["Projects"])


# 1. Create a project
@router.post(
    "/",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def create_project(
    project_data: ProjectCreate,
    db: Session = Depends(get_db)
):
    validate_date_range(project_data.start_date, project_data.end_date)

    project = Project(**project_data.model_dump())

    db.add(project)
    db.commit()
    db.refresh(project)

    return project


# 2. Get all projects
@router.get(
    "/",
    response_model=list[ProjectResponse],
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            LABOUR_MANAGER,
            CONTRACTOR
        ))
    ]
)
def get_projects(
    search: str | None = None,
    status: str | None = None,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db)
):
    query = db.query(Project)

    if search:
        query = query.filter(
            or_(
                Project.name.ilike(f"%{search}%"),
                Project.location.ilike(f"%{search}%")
            )
        )

    if status:
        query = query.filter(
            Project.status == status
        )

    return query.order_by(
        Project.id.desc()
    ).offset(skip).limit(limit).all()

# 3. Get a project by ID
@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[
        Depends(require_roles(
            ADMIN,
            PROJECT_MANAGER,
            SITE_ENGINEER,
            LABOUR_MANAGER,
            CONTRACTOR
        ))
    ]
)
def get_project(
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

    return project


# 4. Update a project
@router.put(
    "/{project_id}",
    response_model=ProjectResponse,
    dependencies=[
        Depends(require_roles(ADMIN, PROJECT_MANAGER))
    ]
)
def update_project(
    project_id: int,
    project_data: ProjectUpdate,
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

    update_data = project_data.model_dump(
        exclude_unset=True
    )

    new_start_date = update_data.get(
        "start_date", project.start_date
    )

    new_end_date = update_data.get(
        "end_date", project.end_date
    )

    if new_start_date is None:
        raise HTTPException(
            status_code=400,
            detail="Start date cannot be null"
        )

    if new_end_date and new_end_date < new_start_date:
        raise HTTPException(
            status_code=400,
            detail="End date cannot be before start date"
        )
    validate_date_range(new_start_date, new_end_date)


    for key, value in update_data.items():
        setattr(project, key, value)

    db.commit()
    db.refresh(project)

    return project


# 5. Delete a project
@router.delete(
    "/{project_id}",
    dependencies=[
        Depends(require_roles(ADMIN))
    ]
)
def delete_project(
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

    db.delete(project)
    db.commit()

    return {
        "message": "Project deleted successfully"
    }