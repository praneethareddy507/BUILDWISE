# TODO: Implement this module.

from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, String, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Attendance(Base):
    __tablename__ = "attendance"

    __table_args__ = (
        UniqueConstraint(
            "labourer_id",
            "attendance_date",
            name="uq_labourer_attendance_date"
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, index=True)

    labourer_id: Mapped[int] = mapped_column(
        ForeignKey("labourers.id"), nullable=False
    )

    attendance_date: Mapped[date] = mapped_column(
        Date, nullable=False, index=True
    )

    status: Mapped[str] = mapped_column(
        String(20), nullable=False
    )

    check_in: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    check_out: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    remarks: Mapped[str | None] = mapped_column(
        String(255), nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False
    )
