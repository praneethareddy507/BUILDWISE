import pytest
from decimal import Decimal
from datetime import date, timedelta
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


@pytest.fixture
def application_data(created_tender, created_contractor):
    return {
        "tender_id": created_tender["id"],
        "contractor_id": created_contractor["id"],
        "quoted_amount": 450000,
        "proposal": "Automated tender application test",
    }


@pytest.fixture
def created_application(client, admin_headers, application_data):
    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_submit_application(created_application, application_data):
    assert created_application["id"] > 0
    assert created_application["status"] == "Submitted"
    assert created_application["tender_id"] == application_data["tender_id"]
    assert created_application["contractor_id"] == application_data["contractor_id"]
    assert Decimal(str(created_application["quoted_amount"])) == 450000


def test_list_applications(client, admin_headers, created_application):
    response = client.get(
        "/tender-applications",
        headers=admin_headers,
    )
    assert response.status_code == 200, response.text

    assert any(
        a["id"] == created_application["id"]
        for a in response.json()
    )


def test_duplicate_application(
    client, admin_headers, application_data, created_application
):
    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 409, response.text


@pytest.mark.parametrize(
    "field", ["tender_id", "contractor_id"]
)
def test_invalid_application_reference(
    client, admin_headers, application_data, field
):
    application_data[field] = 2147483647

    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 404, response.text


@pytest.mark.parametrize("amount", [-1000, 0])
def test_invalid_quoted_amount(
    client, admin_headers, application_data, amount
):
    application_data["quoted_amount"] = amount

    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


@pytest.mark.parametrize(
    "field",
    ["tender_id", "contractor_id", "quoted_amount"],
)
def test_missing_application_field(
    client, admin_headers, application_data, field
):
    application_data.pop(field)

    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


def test_inactive_contractor(
    client, admin_headers, application_data
):
    engine = create_engine(settings.DATABASE_URL)

    try:
        with engine.begin() as connection:
            assert connection.execute(
                text("SELECT current_database()")
            ).scalar() == "buildwise_test_db"

            connection.execute(
                text(
                    "UPDATE contractors SET is_active = false "
                    "WHERE id = :id"
                ),
                {"id": application_data["contractor_id"]},
            )
    finally:
        engine.dispose()

    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 400, response.text


def test_expired_tender_application(
    client, admin_headers, application_data
):
    engine = create_engine(settings.DATABASE_URL)

    try:
        with engine.begin() as connection:
            assert connection.execute(
                text("SELECT current_database()")
            ).scalar() == "buildwise_test_db"

            connection.execute(
                text(
                    "UPDATE tenders SET submission_deadline = :deadline "
                    "WHERE id = :id"
                ),
                {
                    "deadline": date.today() - timedelta(days=1),
                    "id": application_data["tender_id"],
                },
            )
    finally:
        engine.dispose()

    response = client.post(
        "/tender-applications",
        json=application_data,
        headers=admin_headers,
    )
    assert response.status_code == 400, response.text


def test_approve_application(
    client, admin_headers, created_application
):
    application_id = created_application["id"]

    response = client.patch(
        f"/tender-applications/{application_id}/decision",
        json={"status": "Approved"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "Approved"

    response = client.get(
        "/tenders",
        headers=admin_headers,
    )
    assert response.status_code == 200, response.text

    tender = next(
        t for t in response.json()
        if t["id"] == created_application["tender_id"]
    )

    assert tender["status"] == "Awarded"


def test_reject_application(
    client, admin_headers, created_application
):
    application_id = created_application["id"]

    response = client.patch(
        f"/tender-applications/{application_id}/decision",
        json={"status": "Rejected"},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["status"] == "Rejected"

    response = client.get("/tenders", headers=admin_headers)
    assert response.status_code == 200, response.text

    tender = next(
        t for t in response.json()
        if t["id"] == created_application["tender_id"]
    )

    assert tender["status"] == "Open"


def test_invalid_application_decision(
    client, admin_headers, created_application
):
    application_id = created_application["id"]

    response = client.patch(
        f"/tender-applications/{application_id}/decision",
        json={"status": "Invalid"},
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


def test_review_application_twice(
    client, admin_headers, created_application
):
    application_id = created_application["id"]

    url = f"/tender-applications/{application_id}/decision"

    response = client.patch(
        url,
        json={"status": "Approved"},
        headers=admin_headers,
    )
    assert response.status_code == 200, response.text

    response = client.patch(
        url,
        json={"status": "Rejected"},
        headers=admin_headers,
    )
    assert response.status_code == 400, response.text


def test_nonexistent_application_decision(client, admin_headers):
    response = client.patch(
        "/tender-applications/2147483647/decision",
        json={"status": "Approved"},
        headers=admin_headers,
    )
    assert response.status_code == 404, response.text


def test_automatic_rejection_of_other_applications(
    client,
    admin_headers,
    created_application,
    contractor_data,
):
    from uuid import uuid4

    contractor_data["email"] = f"second_{uuid4().hex}@example.com"

    response = client.post(
        "/contractors",
        json=contractor_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text

    second_contractor = response.json()

    response = client.post(
        "/tender-applications",
        json={
            "tender_id": created_application["tender_id"],
            "contractor_id": second_contractor["id"],
            "quoted_amount": 460000,
            "proposal": "Second application",
        },
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text

    second_application = response.json()

    response = client.patch(
        f"/tender-applications/{created_application['id']}/decision",
        json={"status": "Approved"},
        headers=admin_headers,
    )
    assert response.status_code == 200, response.text

    response = client.get(
        "/tender-applications",
        headers=admin_headers,
    )
    assert response.status_code == 200, response.text

    applications = response.json()

    rejected = next(
        a for a in applications
        if a["id"] == second_application["id"]
    )

    assert rejected["status"] == "Rejected"


def test_unauthenticated_application(client, application_data):
    response = client.post(
        "/tender-applications",
        json=application_data,
    )
    assert response.status_code == 401, response.text


def test_unauthenticated_application_list(client):
    response = client.get("/tender-applications")
    assert response.status_code == 401, response.text