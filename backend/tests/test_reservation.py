from .conftest import client


def test_get_reservations():

    response = client.get("/api/v1/reservations")

    assert response.status_code in [200, 401]


def test_single_reservation():

    response = client.get("/api/v1/reservations/1")

    assert response.status_code in [200, 401, 404]