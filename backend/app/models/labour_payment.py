# TODO: Implement this module.

from datetime import date, datetime
from decimal import Decimal
from sqlalchemy import CheckConstraint

from sqlalchemy import ( 
    Date,
    DateTime,
    ForeignKey,
    Numeric,
    String,
    func,
)

from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class LabourPayment(Base):
    __tablename__ = "labour_payments"
    __table_args__ = (
        CheckConstraint(
            "total_amount > 0",
            name="ck_payment_total_positive"
        ),
        CheckConstraint(
            "paid_amount >= 0",
            name="ck_payment_paid_nonnegative"
        ),
        CheckConstraint(
            "paid_amount <= total_amount",
            name="ck_payment_no_overpayment"
        ),
        CheckConstraint(
            "pending_amount = total_amount - paid_amount",
            name="ck_payment_pending_balance"
        ),
        CheckConstraint(
            """
            (period_start IS NULL AND period_end IS NULL)
            OR
            (period_start IS NOT NULL
             AND period_end IS NOT NULL
             AND period_end >= period_start)
            """,
            name="ck_payment_period"
        ),
    )

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    labourer_id: Mapped[int] = mapped_column(
        ForeignKey("labourers.id"),
        nullable=False
    )

    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id"),
        nullable=False
    )

    payment_date: Mapped[date] = mapped_column(
        Date,
        nullable=False
    )

    period_start: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )

    period_end: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )

    total_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    paid_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        default=0,
        nullable=False
    )

    pending_amount: Mapped[Decimal] = mapped_column(
        Numeric(12, 2),
        nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(20),
        default="Pending",
        nullable=False
    )

    payment_method: Mapped[str | None] = mapped_column(
        String(30),
        nullable=True
    )

    remarks: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )