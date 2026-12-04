# TODO: Implement this module.

from datetime import datetime
from decimal import Decimal

from sqlalchemy import (
    String, Text, DateTime, ForeignKey, Numeric, func
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class BOQItem(Base):
    __tablename__ = "boq_items"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    project_id: Mapped[int] = mapped_column(
        ForeignKey("projects.id"), nullable=False
    )

    item_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    unit: Mapped[str] = mapped_column(
        String(30), nullable=False
    )

    quantity: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False
    )

    unit_price: Mapped[Decimal] = mapped_column(
        Numeric(12, 2), nullable=False
    )

    total_cost: Mapped[Decimal] = mapped_column(
        Numeric(14, 2), nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
