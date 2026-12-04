# TODO: Implement this module.

from pydantic import BaseModel, ConfigDict, EmailStr, Field, model_validator
from typing import Optional
from datetime import datetime


class UserCreate(BaseModel):
    full_name: str = Field(min_length=3, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=15)
    password: str = Field(min_length=8)
    confirm_password: str

    @model_validator(mode="after")
    def check_passwords(self):
        if self.password != self.confirm_password:
            raise ValueError("Passwords do not match")
        return self


class UserResponse(BaseModel):
    id: int
    full_name: str
    email: EmailStr
    phone: Optional[str]
    role_id: int
    is_active: bool
    created_at: datetime

    model_config = {"from_attributes": True}

class RoleResponse(BaseModel):
    id: int
    name: str
    model_config = ConfigDict(from_attributes=True)


class UserRoleUpdate(BaseModel):
    role_id: int = Field(gt=0)


class UserStatusUpdate(BaseModel):
    is_active: bool
