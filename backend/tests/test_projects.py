# TODO: Implement this module.
import pytest
from uuid import uuid4
from sqlalchemy import create_engine, text
from app.core.config import settings


@pytest.fixture
def admin_headers(client):
    email = f"admin_{uuid4().hex}@example.com"
    password = "TestPassword123"

    response = client.post(
        "/auth/register",
        json={
            "full_name": "Project Test Admin",
            "email": email,
            "phone": None,
            "password": password,
            "confirm_password": password,
        },
    )

    assert response.status_code == 201, response.text

    engine = create_engine(settings.DATABASE_URL)

    try:
        with engine.begin() as connection:
            assert connection.execute(
                text("SELECT current_database()")
            ).scalar() == "buildwise_test_db"

            connection.execute(
                text(
                    "UPDATE users SET role_id = "
                    "(SELECT id FROM roles WHERE name = 'Admin') "
                    "WHERE email = :email"
                ),
                {"email": email},
            )
    finally:
        engine.dispose()

    response = client.post(
        "/auth/login",
        data={
            "username": email,
            "password": password,
        },
    )

    assert response.status_code == 200, response.text

    return {
        "Authorization": f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def project_data():
    return {
        "name": f"Test Project {uuid4().hex[:8]}",
        "description": "Automated project testing",
        "location": "Hyderabad",
        "start_date": "2027-01-01",
        "end_date": "2027-12-31",
        "estimated_budget": 1000000,
        "status": "Planning",
    }


@pytest.fixture
def created_project(client, admin_headers, project_data):
    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code in (200, 201), response.text
    return response.json()


def test_create_project(client, admin_headers, project_data):
    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code in (200, 201), response.text
    assert response.json()["name"] == project_data["name"]


def test_get_projects(client, admin_headers):
    response = client.get(
        "/projects/",
        headers=admin_headers,
    )

    assert response.status_code == 200


def test_get_project(client, admin_headers, created_project):
    project_id = created_project["id"]

    response = client.get(
        f"/projects/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["id"] == project_id


def test_update_project(
    client, admin_headers, created_project, project_data
):
    project_id = created_project["id"]
    project_data["name"] = "Updated Test Project"
    project_data["status"] = "Active"

    response = client.put(
        f"/projects/{project_id}",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["name"] == "Updated Test Project"
    assert response.json()["status"] == "Active"


def test_delete_project(client, admin_headers, created_project):
    project_id = created_project["id"]

    response = client.delete(
        f"/projects/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code in (200, 204), response.text

    response = client.get(
        f"/projects/{project_id}",
        headers=admin_headers,
    )

    assert response.status_code == 404


def test_nonexistent_project(client, admin_headers):
    response = client.get(
        "/projects/2147483647",
        headers=admin_headers,
    )

    assert response.status_code == 404


def test_negative_budget(client, admin_headers, project_data):
    project_data["estimated_budget"] = -1000

    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code in (400, 422), response.text


def test_invalid_project_dates(client, admin_headers, project_data):
    project_data["end_date"] = "2026-01-01"

    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code in (400, 422), response.text


def test_missing_project_name(client, admin_headers, project_data):
    del project_data["name"]

    response = client.post(
        "/projects/",
        json=project_data,
        headers=admin_headers,
    )

    assert response.status_code == 422


def test_unauthenticated_project_creation(client, project_data):
    response = client.post(
        "/projects/",
        json=project_data,
    )

    assert response.status_code == 401