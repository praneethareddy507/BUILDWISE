import pytest
from uuid import uuid4

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)


@pytest.fixture
def contractor_data():
    return {
        "company_name": f"Test Construction {uuid4().hex[:8]}",
        "contact_person": "Test Contractor",
        "email": f"contractor_{uuid4().hex}@example.com",
        "phone": "9876543210",
        "address": "Hyderabad",
        "specialization": "Civil Construction",
    }


@pytest.fixture
def created_contractor(
    client, admin_headers, contractor_data
):
    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    return response.json()


def test_create_contractor(
    created_contractor, contractor_data
):
    assert created_contractor["id"] > 0
    assert created_contractor["company_name"] == contractor_data["company_name"]
    assert created_contractor["email"] == contractor_data["email"]
    assert created_contractor["is_active"] is True


def test_list_contractors(
    client, admin_headers, created_contractor
):
    response = client.get(
        "/contractors",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    assert any(
        contractor["id"] == created_contractor["id"]
        for contractor in response.json()
    )


def test_duplicate_contractor_email(
    client, admin_headers,
    created_contractor, contractor_data
):
    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 409, response.text


@pytest.mark.parametrize(
    "field",
    [
        "company_name",
        "contact_person",
        "phone",
        "specialization",
    ],
)
def test_missing_contractor_field(
    client, admin_headers, contractor_data, field
):
    contractor_data.pop(field)

    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_contractor_without_email(
    client, admin_headers, contractor_data
):
    contractor_data["email"] = None

    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["email"] is None


def test_unauthenticated_contractor_creation(
    client, contractor_data
):
    response = client.post(
        "/contractors",
        json=contractor_data,
    )

    assert response.status_code == 401, response.text


def test_unauthenticated_contractor_list(client):
    response = client.get("/contractors")

    assert response.status_code == 401, response.text


def test_invalid_contractor_email(
    client, admin_headers, contractor_data
):
    contractor_data["email"] = "invalid-email"

    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_invalid_contractor_phone(
    client, admin_headers, contractor_data
):
    contractor_data["phone"] = "abcdefghij"

    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_empty_contractor_name(
    client, admin_headers, contractor_data
):
    contractor_data["company_name"] = ""

    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text