import pytest
from uuid import uuid4

from test_projects import admin_headers


PASSWORD = "TestPassword123"


@pytest.fixture
def new_user(client):
    email = f"user_{uuid4().hex}@example.com"

    response = client.post(
        "/auth/register",
        json={
            "full_name": "User Management Test",
            "email": email,
            "phone": None,
            "password": PASSWORD,
            "confirm_password": PASSWORD,
        },
    )

    assert response.status_code == 201, response.text
    return response.json()


@pytest.fixture
def user_headers(client, new_user):
    response = client.post(
        "/auth/login",
        data={
            "username": new_user["email"],
            "password": PASSWORD,
        },
    )

    assert response.status_code == 200, response.text

    return {
        "Authorization":
            f"Bearer {response.json()['access_token']}"
    }


@pytest.fixture
def roles(client, admin_headers):
    response = client.get(
        "/users/roles",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    return {
        role["name"]: role["id"]
        for role in response.json()
    }


@pytest.fixture
def current_admin(client, admin_headers):
    response = client.get(
        "/auth/me",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    return response.json()


@pytest.fixture
def another_admin(
    client, admin_headers, new_user, roles
):
    response = client.patch(
        f"/users/{new_user['id']}/role",
        json={"role_id": roles["Admin"]},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    return response.json()


def test_list_users(
    client, admin_headers, new_user
):
    response = client.get(
        "/users/",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    users = response.json()

    assert any(
        user["id"] == new_user["id"]
        for user in users
    )


def test_available_roles(roles):
    assert set(roles.keys()) == {
        "Admin",
        "Project Manager",
        "Site Engineer",
        "Labour Manager",
        "Contractor",
    }


def test_get_user(
    client, admin_headers, new_user
):
    response = client.get(
        f"/users/{new_user['id']}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["email"] == new_user["email"]


def test_password_not_exposed(
    client, admin_headers, new_user
):
    response = client.get(
        f"/users/{new_user['id']}",
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text

    data = response.json()

    assert "password" not in data
    assert "hashed_password" not in data
    assert "confirm_password" not in data


def test_nonexistent_user(client, admin_headers):
    response = client.get(
        "/users/2147483647",
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


@pytest.mark.parametrize(
    "role_name",
    [
        "Project Manager",
        "Site Engineer",
        "Labour Manager",
        "Admin",
    ],
)
def test_change_user_role(
    client, admin_headers, new_user,
    roles, role_name
):
    response = client.patch(
        f"/users/{new_user['id']}/role",
        json={"role_id": roles[role_name]},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["role_id"] == roles[role_name]

    response = client.get(
        f"/users/{new_user['id']}",
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["role_id"] == roles[role_name]


def test_invalid_role(
    client, admin_headers, new_user
):
    response = client.patch(
        f"/users/{new_user['id']}/role",
        json={"role_id": 2147483647},
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


@pytest.mark.parametrize("role_id", [0, -1])
def test_invalid_role_id(
    client, admin_headers, new_user, role_id
):
    response = client.patch(
        f"/users/{new_user['id']}/role",
        json={"role_id": role_id},
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_change_nonexistent_user_role(
    client, admin_headers, roles
):
    response = client.patch(
        "/users/2147483647/role",
        json={"role_id": roles["Contractor"]},
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_deactivate_user(
    client, admin_headers, new_user
):
    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["is_active"] is False


def test_reactivate_user(
    client, admin_headers, new_user
):
    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 200

    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={"is_active": True},
        headers=admin_headers,
    )

    assert response.status_code == 200, response.text
    assert response.json()["is_active"] is True

    response = client.post(
        "/auth/login",
        data={
            "username": new_user["email"],
            "password": PASSWORD,
        },
    )

    assert response.status_code == 200, response.text


def test_inactive_user_cannot_login(
    client, admin_headers, new_user
):
    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 200

    response = client.post(
        "/auth/login",
        data={
            "username": new_user["email"],
            "password": PASSWORD,
        },
    )

    assert response.status_code == 403, response.text


def test_deactivated_user_existing_token(
    client, admin_headers, new_user, user_headers
):
    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 200

    response = client.get(
        "/auth/me",
        headers=user_headers,
    )

    assert response.status_code in (401, 403), response.text


def test_admin_cannot_change_own_role(
    client, admin_headers, current_admin, roles
):
    response = client.patch(
        f"/users/{current_admin['id']}/role",
        json={"role_id": roles["Contractor"]},
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_admin_cannot_deactivate_self(
    client, admin_headers, current_admin
):
    response = client.patch(
        f"/users/{current_admin['id']}/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 400, response.text


def test_cannot_change_another_admin_role(
    client, admin_headers, another_admin, roles
):
    response = client.patch(
        f"/users/{another_admin['id']}/role",
        json={"role_id": roles["Contractor"]},
        headers=admin_headers,
    )

    assert response.status_code == 403, response.text


def test_cannot_deactivate_another_admin(
    client, admin_headers, another_admin
):
    response = client.patch(
        f"/users/{another_admin['id']}/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 403, response.text


def test_nonexistent_user_status(
    client, admin_headers
):
    response = client.patch(
        "/users/2147483647/status",
        json={"is_active": False},
        headers=admin_headers,
    )

    assert response.status_code == 404, response.text


def test_missing_role_field(
    client, admin_headers, new_user
):
    response = client.patch(
        f"/users/{new_user['id']}/role",
        json={},
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_missing_status_field(
    client, admin_headers, new_user
):
    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={},
        headers=admin_headers,
    )

    assert response.status_code == 422, response.text


def test_contractor_cannot_change_role(
    client, new_user, user_headers, roles
):
    response = client.patch(
        f"/users/{new_user['id']}/role",
        json={"role_id": roles["Admin"]},
        headers=user_headers,
    )

    assert response.status_code == 403, response.text


def test_contractor_cannot_change_status(
    client, new_user, user_headers
):
    response = client.patch(
        f"/users/{new_user['id']}/status",
        json={"is_active": False},
        headers=user_headers,
    )

    assert response.status_code == 403, response.text


@pytest.mark.parametrize(
    "endpoint",
    ["/users/", "/users/roles"],
)
def test_unauthenticated_users(client, endpoint):
    response = client.get(endpoint)

    assert response.status_code == 401, response.text