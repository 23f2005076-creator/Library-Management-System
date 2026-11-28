import pytest
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def login(email: str, password: str):

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": email,
            "password": password,
        },
    )

    assert response.status_code == 200

    token = response.json()["access_token"]

    return {
        "Authorization": f"Bearer {token}"
    }


@pytest.fixture
def member_headers():

    return login(
        "arin1@gmail.com",
        "20042004"
    )


@pytest.fixture
def librarian_headers():

    return login(
        "librarian@gmail.com",
        "20042004"
    )


@pytest.fixture
def admin_headers():

    return login(
        "admin@gmail.com",
        "20042004"
    )