from .conftest import client


def test_login():

    client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test Login User",
            "email": "login_test_user@example.com",
            "password": "20042004",
        },
    )

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "login_test_user@example.com",
            "password": "20042004"
        }
    )

    assert response.status_code == 200
    assert "access_token" in response.json()


def test_invalid_login():

    response = client.post(
        "/api/v1/auth/login",
        json={
            "email": "login_test_user@example.com",
            "password": "wrong-password"
        }
    )

    assert response.status_code in [400, 401]
