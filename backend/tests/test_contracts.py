import pytest
from decimal import Decimal
from sqlalchemy import create_engine, text

from app.core.config import settings

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)

from test_construction import (
    contractor_data,
    created_contractor,
)

from test_tenders import (
    tender_data,
    created_tender,
)

from test_tender_applications import (
    application_data,
    created_application,
)


@pytest.fixture
def approved_application(
    client, admin_headers, created_application
):
    response = client.patch(
        f"/tender-applications/{created_application['id']}/decision",
        json={"status": "Approved"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    return response.json()


@pytest.fixture
def contract_data(approved_application):
    return {
        "application_id": approved_application["id"],
        "start_date": "2027-02-01",
        "end_date": "2027-06-30",
        "terms": "Automated contract testing",
    }


@pytest.fixture
def generated_contract(
    client, admin_headers, contract_data
):
    response = client.post(
        "/contracts/generate",
        json=contract_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text

    return response.json()


def test_generate_contract(
    generated_contract,
    approved_application,
    created_tender,
    contract_data,
):
    assert generated_contract["id"] > 0
    assert generated_contract["status"] == "Active"

    assert (
        generated_contract["tender_id"]
        == approved_application["tender_id"]
    )

    assert (
        generated_contract["contractor_id"]
        == approved_application["contractor_id"]
    )

    assert (
        generated_contract["project_id"]
        == created_tender["project_id"]
    )

    assert generated_contract["start_date"] == contract_data["start_date"]
    assert generated_contract["end_date"] == contract_data["end_date"]
    assert generated_contract["terms"] == contract_data["terms"]


def test_contract_value(
    generated_contract, approved_application
):
    assert Decimal(
        str(generated_contract["contract_value"])
    ) == Decimal(
        str(approved_application["quoted_amount"])
    )


def test_contract_number(generated_contract):
    assert generated_contract["contract_number"].startswith(
        "BW-CON-"
    )


def test_list_contracts(
    client, admin_headers, generated_contract
):
    response = client.get(
        "/contracts",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    assert any(
        c["id"] == generated_contract["id"]
        for c in response.json()
    )


def test_duplicate_contract(
    client,
    admin_headers,
    contract_data,
    generated_contract,
):
    response = client.post(
        "/contracts/generate",
        json=contract_data,
        headers=admin_headers,
    )

    assert response.status_code == 409, response.text


def test_invalid_contract_dates(
    client, admin_headers, contract_data
):
    contract_data["end_date"] = "2027-01-01"

    response = client.post(
        "/contracts/generate",
        json=contract_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_nonexistent_application(
    client, admin_headers
):
    response = client.post(
        "/contracts/generate",
        json={
            "application_id": 2147483647,
            "start_date": "2027-02-01",
            "end_date": "2027-06-30",
        },
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_unapproved_application(
    client, admin_headers, created_application
):
    response = client.post(
        "/contracts/generate",
        json={
            "application_id": created_application["id"],
            "start_date": "2027-02-01",
            "end_date": "2027-06-30",
        },
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_rejected_application(
    client, admin_headers, created_application
):
    response = client.patch(
        f"/tender-applications/{created_application['id']}/decision",
        json={"status": "Rejected"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    response = client.post(
        "/contracts/generate",
        json={
            "application_id": created_application["id"],
            "start_date": "2027-02-01",
            "end_date": "2027-06-30",
        },
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_inactive_contractor_contract(
    client,
    admin_headers,
    approved_application,
    contract_data,
):
    engine = create_engine(settings.DATABASE_URL)

    try:
        with engine.begin() as connection:
            assert connection.execute(
                text("SELECT current_database()")
            ).scalar() == "buildwise_test_db"

            connection.execute(
                text(
                    "UPDATE contractors "
                    "SET is_active = false "
                    "WHERE id = :id"
                ),
                {
                    "id": approved_application["contractor_id"]
                },
            )
    finally:
        engine.dispose()

    response = client.post(
        "/contracts/generate",
        json=contract_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


@pytest.mark.parametrize(
    "field",
    ["application_id", "start_date", "end_date"],
)
def test_missing_contract_field(
    client, admin_headers, contract_data, field
):
    contract_data.pop(field)

    response = client.post(
        "/contracts/generate",
        json=contract_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_contract_without_terms(
    client, admin_headers, contract_data
):
    contract_data.pop("terms")

    response = client.post(
        "/contracts/generate",
        json=contract_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["terms"] is None


def test_unauthenticated_contract_generation(client):
    response = client.post(
        "/contracts/generate",
        json={
            "application_id": 1,
            "start_date": "2027-02-01",
            "end_date": "2027-06-30",
        },
    )

    assert response.status_code == 401, response.text


def test_unauthenticated_contract_list(client):
    response = client.get("/contracts")

    assert response.status_code == 401, response.text