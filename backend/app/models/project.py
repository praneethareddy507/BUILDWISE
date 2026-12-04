# TODO: Implement this module.

from datetime import date, datetime

from sqlalchemy import String, Text, Date, DateTime, Numeric, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Project(Base):
    __tablename__ = "projects"

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    name: Mapped[str] = mapped_column(
        String(150), nullable=False, index=True
    )

    description: Mapped[str | None] = mapped_column(
        Text, nullable=True
    )

    location: Mapped[str] = mapped_column(
        String(200), nullable=False
    )

    start_date: Mapped[date] = mapped_column(
        Date, nullable=False
    )

    end_date: Mapped[date | None] = mapped_column(
        Date, nullable=True
    )

    estimated_budget: Mapped[float] = mapped_column(
        Numeric(14, 2), nullable=False
    )

    status: Mapped[str] = mapped_column(
        String(30), default="Planning", nullable=False
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
