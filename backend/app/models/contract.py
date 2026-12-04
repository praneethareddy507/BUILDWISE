# TODO: Implement this module.

from datetime import date, datetime
from decimal import Decimal
from sqlalchemy import UniqueConstraint
from sqlalchemy import (
    String, Text, Date, DateTime, ForeignKey, Numeric, func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Contract(Base):
    __tablename__ = "contracts"
    __table_args__ = (
        UniqueConstraint(
            "tender_id",
            name="uq_contract_tender"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id"), nullable=False
    )

    contractor_id: Mapped[int] = mapped_column(
        ForeignKey("contractors.id"), nullable=False
    )

    tender_id: Mapped[int | None] = mapped_column(
        ForeignKey("tenders.id"), nullable=True
    )

    contract_number: Mapped[str] = mapped_column(
        String(50), unique=True, nullable=False
    )

    contract_value: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False
    )

    start_date: Mapped[date] = mapped_column(
        Date, nullable=False
    )

    end_date: Mapped[date] = mapped_column(
        Date, nullable=False
    )

    terms: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(30), default="Active", nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
