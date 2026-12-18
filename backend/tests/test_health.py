from sqlalchemy import create_engine, text
from app.core.config import settings


def test_backend_health(client):
    response = client.get("/health")
    assert response.status_code == 200


def test_database_health(client):
    response = client.get("/health/database")
    assert response.status_code == 200


def test_correct_database():
    engine = create_engine(settings.DATABASE_URL)

    try:
        with engine.connect() as connection:
            result = connection.execute(
                text("SELECT current_database()")
            ).scalar()

            assert result == "buildwise_test_db"
    finally:
        engine.dispose()


def test_swagger_documentation(client):
    response = client.get("/docs")
    assert response.status_code == 200


def test_openapi_schema(client):
    response = client.get("/openapi.json")
    assert response.status_code == 200
    assert "paths" in response.json()


def test_unauthenticated_project_access(client):
    response = client.get("/projects/")
    assert response.status_code == 401


def test_unauthenticated_user_access(client):
    response = client.get("/users/")
    assert response.status_code == 401


def test_unauthenticated_labour_access(client):
    response = client.get("/labourers")
    assert response.status_code == 401