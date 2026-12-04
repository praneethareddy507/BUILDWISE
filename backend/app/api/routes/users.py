from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models import User, Role

from app.core.permissions import require_roles, ADMIN

from app.schemas.user import (
    UserResponse,
    RoleResponse,
    UserRoleUpdate,
    UserStatusUpdate,
)


router = APIRouter(
    prefix="/users",
    tags=["User Management"],
    dependencies=[Depends(require_roles(ADMIN))]
)


# ---------- GET ALL USERS ----------

@router.get("/", response_model=list[UserResponse])
def get_users(db: Session = Depends(get_db)):

    return db.query(User).order_by(User.id.desc()).all()


# ---------- GET AVAILABLE ROLES ----------

@router.get("/roles", response_model=list[RoleResponse])
def get_roles(db: Session = Depends(get_db)):

    return db.query(Role).order_by(Role.id).all()


# ---------- GET USER BY ID ----------

@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


# ---------- UPDATE USER ROLE ----------

@router.patch(
    "/{user_id}/role",
    response_model=UserResponse
)
def update_user_role(
    user_id: int,
    data: UserRoleUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN))
):
    if current_user.id == user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own role"
        )

    user = db.query(User).filter(
        User.id == user_id
    ).with_for_update().first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    role = db.query(Role).filter(
        Role.id == data.role_id
    ).first()

    if not role:
        raise HTTPException(
            status_code=404,
            detail="Role not found"
        )

    if user.role.name == ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Cannot modify another Admin's role"
        )

    user.role_id = role.id

    db.commit()
    db.refresh(user)

    return user


# ---------- ACTIVATE OR DEACTIVATE USER ----------

@router.patch(
    "/{user_id}/status",
    response_model=UserResponse
)
def update_user_status(
    user_id: int,
    data: UserStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles(ADMIN))
):
    if current_user.id == user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot change your own account status"
        )

    user = db.query(User).filter(
        User.id == user_id
    ).with_for_update().first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.role.name == ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Cannot modify another Admin's account status"
        )

    user.is_active = data.is_active

    db.commit()
    db.refresh(user)

    return user