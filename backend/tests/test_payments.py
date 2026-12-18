import pytest
from datetime import date, timedelta
from decimal import Decimal

from test_labour import (
    admin_headers,
    project_data,
    created_project,
    labourer_data,
    created_labourer,
)


@pytest.fixture
def wage_data(client, admin_headers, created_labourer):
    start = date.today() - timedelta(days=4)

    statuses = ["Present", "Present", "Half Day", "Absent"]

    for index, status in enumerate(statuses):
        response = client.post(
            "/attendance",
            json={
                "labourer_id": created_labourer["id"],
                "attendance_date": (
                    start + timedelta(days=index)
                ).isoformat(),
                "status": status,
            },
            headers=admin_headers,
        )
        assert response.status_code == 201, response.text

    return {
        "labourer_id": created_labourer["id"],
        "start_date": start.isoformat(),
        "end_date": (start + timedelta(days=3)).isoformat(),
    }


@pytest.fixture
def payment_data(wage_data):
    return {
        **wage_data,
        "paid_amount": 1500,
        "payment_method": "Cash",
        "remarks": "Automated payment test",
    }


@pytest.fixture
def generated_payment(client, admin_headers, payment_data):
    response = client.post(
        "/payments/generate",
        json=payment_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_wage_calculation(client, admin_headers, wage_data):
    response = client.post(
        "/wages/calculate",
        json=wage_data,
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    result = response.json()

    assert result["present_days"] == 2
    assert result["half_days"] == 1
    assert result["absent_days"] == 1
    assert result["total_attendance_records"] == 4

    assert Decimal(str(result["full_day_amount"])) == 1600
    assert Decimal(str(result["half_day_amount"])) == 400
    assert Decimal(str(result["total_wages"])) == 2000


@pytest.mark.parametrize(
    "paid,pending,status",
    [
        (0, 2000, "Pending"),
        (1500, 500, "Partially Paid"),
        (2000, 0, "Paid"),
    ],
)
def test_payment_generation(
    client, admin_headers, payment_data,
    paid, pending, status
):
    payment_data["paid_amount"] = paid

    response = client.post(
        "/payments/generate",
        json=payment_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    result = response.json()

    assert Decimal(str(result["total_amount"])) == 2000
    assert Decimal(str(result["paid_amount"])) == paid
    assert Decimal(str(result["pending_amount"])) == pending
    assert result["status"] == status
    assert result["period_start"] == payment_data["start_date"]
    assert result["period_end"] == payment_data["end_date"]


def test_overpayment(client, admin_headers, payment_data):
    payment_data["paid_amount"] = 2500

    response = client.post(
        "/payments/generate",
        json=payment_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_negative_payment(client, admin_headers, payment_data):
    payment_data["paid_amount"] = -100

    response = client.post(
        "/payments/generate",
        json=payment_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_duplicate_payment(
    client, admin_headers, generated_payment, payment_data
):
    response = client.post(
        "/payments/generate",
        json=payment_data,
        headers=admin_headers,
    )

    assert response.status_code == 409, response.text


def test_overlapping_payment(
    client, admin_headers, generated_payment, payment_data
):
    payment_data["start_date"] = payment_data["end_date"]
    payment_data["end_date"] = date.today().isoformat()

    response = client.post(
        "/payments/generate",
        json=payment_data,
        headers=admin_headers,
    )

    assert response.status_code == 409, response.text


def test_invalid_wage_dates(client, admin_headers, wage_data):
    wage_data["start_date"], wage_data["end_date"] = (
        wage_data["end_date"],
        wage_data["start_date"],
    )

    response = client.post(
        "/wages/calculate",
        json=wage_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_future_wage_dates(client, admin_headers, wage_data):
    wage_data["end_date"] = (
        date.today() + timedelta(days=1)
    ).isoformat()

    response = client.post(
        "/wages/calculate",
        json=wage_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_no_attendance(client, admin_headers, created_labourer):
    response = client.post(
        "/wages/calculate",
        json={
            "labourer_id": created_labourer["id"],
            "start_date": date.today().isoformat(),
            "end_date": date.today().isoformat(),
        },
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_get_payment(client, admin_headers, generated_payment):
    payment_id = generated_payment["id"]

    response = client.get(
        f"/payments/{payment_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["id"] == payment_id


def test_list_payments(client, admin_headers, generated_payment):
    response = client.get(
        "/payments",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    assert any(
        payment["id"] == generated_payment["id"]
        for payment in response.json()
    )


def test_complete_pending_payment(
    client, admin_headers, generated_payment
):
    payment_id = generated_payment["id"]

    response = client.patch(
        f"/payments/{payment_id}",
        json={"additional_amount": 500},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    result = response.json()

    assert Decimal(str(result["paid_amount"])) == 2000
    assert Decimal(str(result["pending_amount"])) == 0
    assert result["status"] == "Paid"


def test_exceed_pending_balance(
    client, admin_headers, generated_payment
):
    payment_id = generated_payment["id"]

    response = client.patch(
        f"/payments/{payment_id}",
        json={"additional_amount": 600},
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text

    check = client.get(
        f"/payments/{payment_id}",
        headers=admin_headers,
    )

    assert check.status_code == 200
    assert Decimal(str(check.json()["pending_amount"])) == 500


@pytest.mark.parametrize("amount", [-100, 0])
def test_invalid_additional_payment(
    client, admin_headers, generated_payment, amount
):
    payment_id = generated_payment["id"]

    response = client.patch(
        f"/payments/{payment_id}",
        json={"additional_amount": amount},
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_already_paid_payment(
    client, admin_headers, generated_payment
):
    payment_id = generated_payment["id"]

    first = client.patch(
        f"/payments/{payment_id}",
        json={"additional_amount": 500},
        headers=admin_headers,
    )

    assert first.status_code == 200, first.text

    second = client.patch(
        f"/payments/{payment_id}",
        json={"additional_amount": 100},
        headers=admin_headers,
    )

    assert second.status_code == 400, second.text