# TODO: Implement this module.
import os

import pytest
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url


# Safety check before importing the application
database_url = os.environ.get("DATABASE_URL")

if not database_url:
    raise RuntimeError("Test DATABASE_URL is not configured.")

if make_url(database_url).database != "buildwise_test_db":
    raise RuntimeError(
        "Testing stopped: only buildwise_test_db is allowed."
    )

from app.core.config import settings

if make_url(settings.DATABASE_URL) != make_url(database_url):
    raise RuntimeError("Application database configuration mismatch.")

engine = create_engine(database_url)

with engine.connect() as connection:
    database_name = connection.execute(
        text("SELECT current_database()")
    ).scalar()

    if database_name != "buildwise_test_db":
        raise RuntimeError("Incorrect test database.")

engine.dispose()

from fastapi.testclient import TestClient
from app.main import app


@pytest.fixture
def client():
    with TestClient(app) as test_client:
        yield test_client