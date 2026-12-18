# TODO: Implement this module.
import pytest
from uuid import uuid4
from datetime import date, timedelta
from decimal import Decimal

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)


@pytest.fixture
def tender_data(created_project):
    return {
        "project_id": created_project["id"],
        "title": f"Construction Tender {uuid4().hex[:8]}",
        "description": "Automated tender testing",
        "estimated_cost": 500000,
        "submission_deadline": (
            date.today() + timedelta(days=30)
        ).isoformat(),
    }


@pytest.fixture
def created_tender(client, admin_headers, tender_data):
    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text
    return response.json()


def test_create_tender(created_tender, tender_data):
    assert created_tender["id"] > 0
    assert created_tender["title"] == tender_data["title"]
    assert created_tender["project_id"] == tender_data["project_id"]
    assert Decimal(str(created_tender["estimated_cost"])) == 500000
    assert created_tender["status"] == "Open"
    assert created_tender["submission_deadline"] == tender_data["submission_deadline"]


def test_list_tenders(client, admin_headers, created_tender):
    response = client.get(
        "/tenders",
        headers=admin_headers,
    )
    assert response.status_code == 200, response.text
    assert any(
        t["id"] == created_tender["id"]
        for t in response.json()
    )


def test_invalid_tender_project(client, admin_headers, tender_data):
    tender_data["project_id"] = 2147483647

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 404, response.text


@pytest.mark.parametrize("cost", [-1000, 0])
def test_invalid_estimated_cost(client, admin_headers, tender_data, cost):
    tender_data["estimated_cost"] = cost

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


def test_past_submission_deadline(client, admin_headers, tender_data):
    tender_data["submission_deadline"] = (
        date.today() - timedelta(days=1)
    ).isoformat()

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 400, response.text


def test_today_submission_deadline(client, admin_headers, tender_data):
    tender_data["submission_deadline"] = date.today().isoformat()

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text


@pytest.mark.parametrize(
    "field",
    [
        "project_id",
        "title",
        "estimated_cost",
        "submission_deadline",
    ],
)
def test_missing_tender_field(client, admin_headers, tender_data, field):
    tender_data.pop(field)

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


def test_tender_without_description(client, admin_headers, tender_data):
    tender_data.pop("description")

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 201, response.text
    assert response.json()["description"] is None


def test_unauthenticated_tender_creation(client, tender_data):
    response = client.post(
        "/tenders",
        json=tender_data,
    )
    assert response.status_code == 401, response.text


def test_unauthenticated_tender_list(client):
    response = client.get("/tenders")
    assert response.status_code == 401, response.text


@pytest.mark.parametrize("title", ["", "   "])
def test_empty_tender_title(client, admin_headers, tender_data, title):
    tender_data["title"] = title

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


def test_invalid_tender_status(client, admin_headers, tender_data):
    tender_data["status"] = "InvalidStatus"

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text


def test_direct_awarded_tender_creation(client, admin_headers, tender_data):
    tender_data["status"] = "Awarded"

    response = client.post(
        "/tenders",
        json=tender_data,
        headers=admin_headers,
    )
    assert response.status_code == 422, response.text