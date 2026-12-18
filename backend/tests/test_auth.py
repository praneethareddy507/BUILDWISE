# TODO: Implement this module.
import pytest
from uuid import uuid4
from datetime import datetime, timedelta, timezone
from jose import jwt
from app.core.config import settings


@pytest.fixture
def user_data():
    return {
        "full_name": "Test User",
        "email": f"test_{uuid4().hex}@example.com",
        "phone": None,
        "password": "TestPassword123",
        "confirm_password": "TestPassword123",
    }


@pytest.fixture
def registered_user(client, user_data):
    response = client.post("/auth/register", json=user_data)
    assert response.status_code == 201, response.text
    return user_data


@pytest.fixture
def logged_in_user(client, registered_user):
    response = client.post(
        "/auth/login",
        data={
            "username": registered_user["email"],
            "password": registered_user["password"],
        },
    )
    assert response.status_code == 200, response.text
    return response.json()


def test_user_registration(client, user_data):
    response = client.post("/auth/register", json=user_data)
    assert response.status_code == 201
    assert response.json()["email"] == user_data["email"]


def test_duplicate_registration(client, registered_user):
    response = client.post("/auth/register", json=registered_user)
    assert response.status_code == 400


def test_invalid_email(client, user_data):
    user_data["email"] = "invalid-email"
    response = client.post("/auth/register", json=user_data)
    assert response.status_code == 422


def test_short_password(client, user_data):
    user_data["password"] = "123"
    user_data["confirm_password"] = "123"
    response = client.post("/auth/register", json=user_data)
    assert response.status_code == 422


def test_password_mismatch(client, user_data):
    user_data["confirm_password"] = "DifferentPassword123"
    response = client.post("/auth/register", json=user_data)
    assert response.status_code == 422


def test_successful_login(logged_in_user):
    assert "access_token" in logged_in_user
    assert logged_in_user["token_type"] == "bearer"


def test_default_contractor_role(logged_in_user):
    assert logged_in_user["user"]["role"] == "Contractor"


def test_wrong_password(client, registered_user):
    response = client.post(
        "/auth/login",
        data={
            "username": registered_user["email"],
            "password": "WrongPassword123",
        },
    )
    assert response.status_code == 401


def test_unknown_user_login(client):
    response = client.post(
        "/auth/login",
        data={
            "username": f"{uuid4().hex}@example.com",
            "password": "TestPassword123",
        },
    )
    assert response.status_code == 401


def test_authenticated_profile(client, logged_in_user):
    token = logged_in_user["access_token"]

    response = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["email"] == logged_in_user["user"]["email"]
    assert "hashed_password" not in response.json()


def test_invalid_token(client):
    response = client.get(
        "/auth/me",
        headers={"Authorization": "Bearer invalid-token"},
    )
    assert response.status_code == 401


def test_expired_token(client, logged_in_user):
    token = jwt.encode(
        {
            "sub": str(logged_in_user["user"]["id"]),
            "exp": datetime.now(timezone.utc) - timedelta(minutes=5),
        },
        settings.SECRET_KEY,
        algorithm=settings.ALGORITHM,
    )

    response = client.get(
        "/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 401