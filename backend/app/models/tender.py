# TODO: Implement this module.

from sqlalchemy import UniqueConstraint
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    String, Text, Date, DateTime, ForeignKey, Numeric, func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Tender(Base):
    __tablename__ = "tenders"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id"), nullable=False
    )

    title: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    estimated_cost: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False
    )

    submission_deadline: Mapped[date] = mapped_column(
        Date, nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(30), default="Open", nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )


class TenderApplication(Base):
    __tablename__ = "tender_applications"

    __table_args__ = (
        UniqueConstraint(
            "tender_id",
            "contractor_id",
            name="uq_tender_contractor"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    tender_id: Mapped[int] = mapped_column(
        ForeignKey("tenders.id"), nullable=False
    )

    contractor_id: Mapped[int] = mapped_column(
        ForeignKey("contractors.id"), nullable=False
    )

    quoted_amount: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False
    )

    proposal: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    status: Mapped[str] = mapped_column(
        String(30), default="Submitted", nullable=False
    )

    submitted_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
