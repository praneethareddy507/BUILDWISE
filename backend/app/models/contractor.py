# TODO: Implement this module.

from datetime import datetime

from sqlalchemy import String, Text, DateTime, Boolean, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Contractor(Base):
    __tablename__ = "contractors"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    company_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    contact_person: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    email: Mapped[str | None] = mapped_column(
        String(150), unique=True, nullable=True
    )

    phone: Mapped[str] = mapped_column(
        String(15), nullable=False
    )

    address: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    specialization: Mapped[str] = mapped_column(
        String(100), nullable=False
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean, default=True, nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
