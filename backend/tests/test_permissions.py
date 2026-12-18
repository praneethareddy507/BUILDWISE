import pytest
from uuid import uuid4
from sqlalchemy import create_engine, text
from app.core.config import settings

ROLES = [
    "Admin",
    "Project Manager",
    "Site Engineer",
    "Labour Manager",
    "Contractor",
]

ADMIN_PM = ROLES[:2]
LABOUR_VIEW = ROLES[:4]
LABOUR_MANAGE = ADMIN_PM + ["Labour Manager"]
CONSTRUCTION_VIEW = ROLES[:3]

PERMISSIONS = [
    ("/projects/", ROLES),
    ("/dashboard/summary", ADMIN_PM),
    ("/labourers", LABOUR_VIEW),
    ("/attendance", LABOUR_VIEW),
    ("/payments", LABOUR_MANAGE),
    ("/contractors", ADMIN_PM),
    ("/tenders", CONSTRUCTION_VIEW + ["Contractor"]),
    ("/tender-applications", ADMIN_PM),
    ("/contracts", ADMIN_PM),
    ("/boq", CONSTRUCTION_VIEW),
    ("/expenses", CONSTRUCTION_VIEW),
    ("/users/", ["Admin"]),
    ("/users/roles", ["Admin"]),
]


@pytest.fixture(scope="module")
def role_tokens():
    from fastapi.testclient import TestClient
    from app.main import app

    engine = create_engine(settings.DATABASE_URL)
    tokens = {}

    try:
        with engine.connect() as connection:
            database = connection.execute(
                text("SELECT current_database()")
            ).scalar()

            assert database == "buildwise_test_db"

        with TestClient(app) as client:
            for role in ROLES:
                email = f"permission_{uuid4().hex}@example.com"
                password = "TestPassword123"

                response = client.post(
                    "/auth/register",
                    json={
                        "full_name": f"Test {role}",
                        "email": email,
                        "phone": None,
                        "password": password,
                        "confirm_password": password,
                    },
                )

                assert response.status_code == 201, response.text

                with engine.begin() as connection:
                    role_id = connection.execute(
                        text("SELECT id FROM roles WHERE name = :role"),
                        {"role": role},
                    ).scalar_one()

                    connection.execute(
                        text(
                            "UPDATE users SET role_id = :role_id "
                            "WHERE email = :email"
                        ),
                        {"role_id": role_id, "email": email},
                    )

                response = client.post(
                    "/auth/login",
                    data={
                        "username": email,
                        "password": password,
                    },
                )

                assert response.status_code == 200, response.text
                assert response.json()["user"]["role"] == role

                tokens[role] = response.json()["access_token"]

        yield tokens

    finally:
        engine.dispose()


@pytest.mark.parametrize("role", ROLES)
@pytest.mark.parametrize("endpoint,allowed_roles", PERMISSIONS)
def test_backend_role_permission(
    client, role_tokens, role, endpoint, allowed_roles
):
    response = client.get(
        endpoint,
        headers={
            "Authorization": f"Bearer {role_tokens[role]}"
        },
    )

    expected_status = 200 if role in allowed_roles else 403

    assert response.status_code == expected_status, (
        f"Role: {role}, "
        f"Endpoint: {endpoint}, "
        f"Expected: {expected_status}, "
        f"Actual: {response.status_code}, "
        f"Response: {response.text}"
    )

@pytest.fixture
def permission_project_data():
    return {
        "name": f"Permission Project {uuid4().hex[:8]}",
        "description": "Testing project write permissions",
        "location": "Hyderabad",
        "start_date": "2027-01-01",
        "end_date": "2027-12-31",
        "estimated_budget": 500000,
        "status": "Planning",
    }


@pytest.fixture
def permission_project(
    client, role_tokens, permission_project_data
):
    response = client.post(
        "/projects/",
        json=permission_project_data,
        headers={
            "Authorization": f"Bearer {role_tokens['Admin']}"
        },
    )

    assert response.status_code == 201, response.text

    return response.json()


@pytest.mark.parametrize("role", ROLES)
def test_project_create_permission(
    client, role_tokens, role, permission_project_data
):
    response = client.post(
        "/projects/",
        json=permission_project_data,
        headers={
            "Authorization": f"Bearer {role_tokens[role]}"
        },
    )

    expected = 201 if role in ADMIN_PM else 403

    assert response.status_code == expected, response.text


@pytest.mark.parametrize("role", ROLES)
def test_project_update_permission(
    client, role_tokens, role, permission_project
):
    project_id = permission_project["id"]

    response = client.put(
        f"/projects/{project_id}",
        json={"status": "Active"},
        headers={
            "Authorization": f"Bearer {role_tokens[role]}"
        },
    )

    expected = 200 if role in ADMIN_PM else 403

    assert response.status_code == expected, response.text

    check = client.get(
        f"/projects/{project_id}",
        headers={
            "Authorization": f"Bearer {role_tokens['Admin']}"
        },
    )

    assert check.status_code == 200

    expected_status = (
        "Active" if role in ADMIN_PM else "Planning"
    )

    assert check.json()["status"] == expected_status


@pytest.mark.parametrize("role", ROLES)
def test_project_delete_permission(
    client, role_tokens, role, permission_project
):
    project_id = permission_project["id"]

    response = client.delete(
        f"/projects/{project_id}",
        headers={
            "Authorization": f"Bearer {role_tokens[role]}"
        },
    )

    expected = 200 if role == "Admin" else 403

    assert response.status_code == expected, response.text

    check = client.get(
        f"/projects/{project_id}",
        headers={
            "Authorization": f"Bearer {role_tokens['Admin']}"
        },
    )

    expected_get = 404 if role == "Admin" else 200

    assert check.status_code == expected_get
