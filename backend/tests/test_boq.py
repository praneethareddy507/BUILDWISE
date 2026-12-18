import pytest
from decimal import Decimal

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)


@pytest.fixture
def boq_data(created_project):
    return {
        "project_id": created_project["id"],
        "item_name": "Cement",
        "description": "Construction material",
        "unit": "Bags",
        "quantity": 100,
        "unit_price": 350,
    }


@pytest.fixture
def created_boq(client, admin_headers, boq_data):
    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_create_boq(created_boq, boq_data):
    assert created_boq["id"] > 0
    assert created_boq["project_id"] == boq_data["project_id"]
    assert created_boq["item_name"] == boq_data["item_name"]
    assert created_boq["unit"] == boq_data["unit"]


def test_boq_total_cost(created_boq):
    assert Decimal(str(created_boq["quantity"])) == 100
    assert Decimal(str(created_boq["unit_price"])) == 350
    assert Decimal(str(created_boq["total_cost"])) == 35000


def test_decimal_boq_calculation(
    client, admin_headers, boq_data
):
    boq_data["quantity"] = "12.50"
    boq_data["unit_price"] = "150.20"

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert Decimal(
        str(response.json()["total_cost"])
    ) == Decimal("1877.50")


def test_list_boq(client, admin_headers, created_boq):
    response = client.get(
        "/boq",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert any(
        item["id"] == created_boq["id"]
        for item in response.json()
    )


def test_filter_boq_by_project(
    client, admin_headers, created_boq
):
    project_id = created_boq["project_id"]

    response = client.get(
        "/boq",
        params={"project_id": project_id},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    items = response.json()

    assert len(items) > 0

    assert all(
        item["project_id"] == project_id
        for item in items
    )

    assert any(
        item["id"] == created_boq["id"]
        for item in items
    )


def test_invalid_boq_project(
    client, admin_headers, boq_data
):
    boq_data["project_id"] = 2147483647

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


@pytest.mark.parametrize("quantity", [-10, 0])
def test_invalid_boq_quantity(
    client, admin_headers, boq_data, quantity
):
    boq_data["quantity"] = quantity

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_negative_unit_price(
    client, admin_headers, boq_data
):
    boq_data["unit_price"] = -100

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_zero_unit_price(
    client, admin_headers, boq_data
):
    boq_data["unit_price"] = 0

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert Decimal(
        str(response.json()["total_cost"])
    ) == 0


@pytest.mark.parametrize(
    "field",
    [
        "project_id",
        "item_name",
        "unit",
        "quantity",
        "unit_price",
    ],
)
def test_missing_boq_field(
    client, admin_headers, boq_data, field
):
    boq_data.pop(field)

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_boq_without_description(
    client, admin_headers, boq_data
):
    boq_data.pop("description")

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["description"] is None


@pytest.mark.parametrize("name", ["", "   "])
def test_empty_boq_item_name(
    client, admin_headers, boq_data, name
):
    boq_data["item_name"] = name

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


@pytest.mark.parametrize("unit", ["", "   "])
def test_empty_boq_unit(
    client, admin_headers, boq_data, unit
):
    boq_data["unit"] = unit

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_boq_total_cost_manipulation(
    client, admin_headers, boq_data
):
    boq_data["total_cost"] = 1

    response = client.post(
        "/boq",
        json=boq_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    assert Decimal(
        str(response.json()["total_cost"])
    ) == 35000


def test_unauthenticated_boq_creation(client, boq_data):
    response = client.post(
        "/boq",
        json=boq_data,
    )

    assert response.status_code == 401, response.text


def test_unauthenticated_boq_list(client):
    response = client.get("/boq")

    assert response.status_code == 401, response.text