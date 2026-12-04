"""add database integrity constraints

Revision ID: 8145db879e7d
Revises: cae694f4cc28
Create Date: 2026-12-01 12:39:44.903569

"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "8145db879e7d"
down_revision: Union[str, Sequence[str], None] = "cae694f4cc28"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:

    op.create_unique_constraint(
        "uq_contract_tender",
        "contracts",
        ["tender_id"]
    )

    op.create_unique_constraint(
        "uq_tender_contractor",
        "tender_applications",
        ["tender_id", "contractor_id"]
    )

    op.create_check_constraint(
        "ck_payment_total_positive",
        "labour_payments",
        "total_amount > 0"
    )

    op.create_check_constraint(
        "ck_payment_paid_nonnegative",
        "labour_payments",
        "paid_amount >= 0"
    )

    op.create_check_constraint(
        "ck_payment_no_overpayment",
        "labour_payments",
        "paid_amount <= total_amount"
    )

    op.create_check_constraint(
        "ck_payment_pending_balance",
        "labour_payments",
        "pending_amount = total_amount - paid_amount"
    )

    op.create_check_constraint(
        "ck_payment_period",
        "labour_payments",
        """
        (period_start IS NULL AND period_end IS NULL)
        OR
        (period_start IS NOT NULL
         AND period_end IS NOT NULL
         AND period_end >= period_start)
        """
    )


def downgrade() -> None:

    op.drop_constraint(
        "ck_payment_period",
        "labour_payments",
        type_="check"
    )

    op.drop_constraint(
        "ck_payment_pending_balance",
        "labour_payments",
        type_="check"
    )

    op.drop_constraint(
        "ck_payment_no_overpayment",
        "labour_payments",
        type_="check"
    )

    op.drop_constraint(
        "ck_payment_paid_nonnegative",
        "labour_payments",
        type_="check"
    )

    op.drop_constraint(
        "ck_payment_total_positive",
        "labour_payments",
        type_="check"
    )

    op.drop_constraint(
        "uq_tender_contractor",
        "tender_applications",
        type_="unique"
    )

    op.drop_constraint(
        "uq_contract_tender",
        "contracts",
        type_="unique"
    )