import pytest
from datetime import date, timedelta
from decimal import Decimal

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)


@pytest.fixture
def expense_data(created_project):
    return {
        "project_id": created_project["id"],
        "category": "Materials",
        "description": "Cement purchase",
        "amount": 25000,
        "expense_date": date.today().isoformat(),
        "payment_status": "Paid",
        "vendor_name": "Test Supplier",
    }


@pytest.fixture
def created_expense(client, admin_headers, expense_data):
    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    return response.json()


def test_create_expense(created_expense, expense_data):
    assert created_expense["id"] > 0
    assert created_expense["project_id"] == expense_data["project_id"]
    assert created_expense["category"] == "Materials"
    assert created_expense["description"] == "Cement purchase"
    assert created_expense["payment_status"] == "Paid"
    assert Decimal(str(created_expense["amount"])) == 25000


def test_list_expenses(
    client, admin_headers, created_expense
):
    response = client.get(
        "/expenses",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    assert any(
        item["id"] == created_expense["id"]
        for item in response.json()
    )


def test_filter_expenses_by_project(
    client, admin_headers, created_expense
):
    response = client.get(
        "/expenses",
        params={"project_id": created_expense["project_id"]},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    items = response.json()

    assert len(items) > 0

    assert all(
        item["project_id"] == created_expense["project_id"]
        for item in items
    )


def test_filter_expenses_by_category(
    client, admin_headers, created_expense
):
    response = client.get(
        "/expenses",
        params={"category": "Materials"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert len(response.json()) > 0

    assert all(
        item["category"] == "Materials"
        for item in response.json()
    )


def test_filter_expenses_by_status(
    client, admin_headers, created_expense
):
    response = client.get(
        "/expenses",
        params={"payment_status": "Paid"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert len(response.json()) > 0

    assert all(
        item["payment_status"] == "Paid"
        for item in response.json()
    )


def test_invalid_expense_project(
    client, admin_headers, expense_data
):
    expense_data["project_id"] = 2147483647

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


@pytest.mark.parametrize("amount", [-1000, 0])
def test_invalid_expense_amount(
    client, admin_headers, expense_data, amount
):
    expense_data["amount"] = amount

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_decimal_expense_amount(
    client, admin_headers, expense_data
):
    expense_data["amount"] = "1250.75"

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    assert Decimal(
        str(response.json()["amount"])
    ) == Decimal("1250.75")


@pytest.mark.parametrize("status", ["Paid", "Pending"])
def test_valid_payment_status(
    client, admin_headers, expense_data, status
):
    expense_data["payment_status"] = status

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["payment_status"] == status


def test_invalid_payment_status(
    client, admin_headers, expense_data
):
    expense_data["payment_status"] = "InvalidStatus"

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_future_expense_date(
    client, admin_headers, expense_data
):
    expense_data["expense_date"] = (
        date.today() + timedelta(days=1)
    ).isoformat()

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code in (400, 422), response.text


def test_past_expense_date(
    client, admin_headers, expense_data
):
    expense_data["expense_date"] = (
        date.today() - timedelta(days=5)
    ).isoformat()

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text


@pytest.mark.parametrize(
    "field",
    [
        "project_id",
        "category",
        "description",
        "amount",
        "expense_date",
    ],
)
def test_missing_expense_field(
    client, admin_headers, expense_data, field
):
    expense_data.pop(field)

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_expense_without_vendor(
    client, admin_headers, expense_data
):
    expense_data.pop("vendor_name")

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["vendor_name"] is None


def test_default_payment_status(
    client, admin_headers, expense_data
):
    expense_data.pop("payment_status")

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["payment_status"] == "Paid"


@pytest.mark.parametrize("category", ["", "   "])
def test_empty_expense_category(
    client, admin_headers, expense_data, category
):
    expense_data["category"] = category

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


@pytest.mark.parametrize("description", ["", "   "])
def test_empty_expense_description(
    client, admin_headers, expense_data, description
):
    expense_data["description"] = description

    response = client.post(
        "/expenses",
        json=expense_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_unauthenticated_expense_creation(
    client, expense_data
):
    response = client.post(
        "/expenses",
        json=expense_data,
    )

    assert response.status_code == 401, response.text


def test_unauthenticated_expense_list(client):
    response = client.get("/expenses")

    assert response.status_code == 401, response.text
    