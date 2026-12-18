# TODO: Implement this module.
import pytest
from uuid import uuid4
from datetime import date
from decimal import Decimal

from test_projects import (
    admin_headers,
    project_data,
    created_project,
)


@pytest.fixture
def labourer_data(created_project):
    return {
        "full_name": "Test Labourer",
        "phone": str(9000000000 + uuid4().int % 1000000000),
        "skill": "Mason",
        "daily_wage": 800,
        "project_id": created_project["id"],
    }


@pytest.fixture
def created_labourer(client, admin_headers, labourer_data):
    response = client.post(
        "/labourers",
        json=labourer_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def attendance_data(created_labourer):
    return {
        "labourer_id": created_labourer["id"],
        "attendance_date": date.today().isoformat(),
        "status": "Present",
        "remarks": "Automated attendance test",
    }


def test_register_labourer(client, admin_headers, labourer_data):
    response = client.post(
        "/labourers",
        json=labourer_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["full_name"] == labourer_data["full_name"]
    assert Decimal(response.json()["daily_wage"]) == Decimal("800")


def test_list_labourers(client, admin_headers, created_labourer):
    response = client.get(
        "/labourers",
        params={"project_id": created_labourer["project_id"]},
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert any(
        worker["id"] == created_labourer["id"]
        for worker in response.json()
    )


def test_get_labourer(client, admin_headers, created_labourer):
    worker_id = created_labourer["id"]

    response = client.get(
        f"/labourers/{worker_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == worker_id


def test_duplicate_phone(client, admin_headers, created_labourer, labourer_data):
    response = client.post(
        "/labourers",
        json=labourer_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_invalid_project(client, admin_headers, labourer_data):
    labourer_data["project_id"] = 2147483647

    response = client.post(
        "/labourers",
        json=labourer_data,
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


@pytest.mark.parametrize("wage", [-100, 0])
def test_invalid_daily_wage(client, admin_headers, labourer_data, wage):
    labourer_data["daily_wage"] = wage

    response = client.post(
        "/labourers",
        json=labourer_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_invalid_phone(client, admin_headers, labourer_data):
    labourer_data["phone"] = "123"

    response = client.post(
        "/labourers",
        json=labourer_data,
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


@pytest.mark.parametrize(
    "status", ["Present", "Absent", "Half Day"]
)
def test_mark_attendance(client, admin_headers, attendance_data, status):
    attendance_data["status"] = status

    response = client.post(
        "/attendance",
        json=attendance_data,
        headers=admin_headers,
    )

    assert response.status_code == 201, response.text
    assert response.json()["status"] == status


def test_duplicate_attendance(client, admin_headers, attendance_data):
    first = client.post(
        "/attendance",
        json=attendance_data,
        headers=admin_headers,
    )

    assert first.status_code == 201, first.text

    second = client.post(
        "/attendance",
        json=attendance_data,
        headers=admin_headers,
    )

    assert second.status_code == 400, second.text


def test_invalid_attendance_status(client, admin_headers, attendance_data):
    attendance_data["status"] = "Invalid"

    response = client.post(
        "/attendance",
        json=attendance_data,
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_attendance_unknown_labourer(client, admin_headers, attendance_data):
    attendance_data["labourer_id"] = 2147483647

    response = client.post(
        "/attendance",
        json=attendance_data,
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_get_attendance(client, admin_headers, attendance_data):
    created = client.post(
        "/attendance",
        json=attendance_data,
        headers=admin_headers,
    )

    assert created.status_code == 201, created.text

    response = client.get(
        "/attendance",
        params={
            "attendance_date": attendance_data["attendance_date"]
        },
        headers=admin_headers,
    )

    assert response.status_code == 200

    assert any(
        record["id"] == created.json()["id"]
        for record in response.json()
    )