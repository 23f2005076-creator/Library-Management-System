from .conftest import client


def test_get_borrow_history():

    response = client.get("/api/v1/borrow")

    assert response.status_code in [200, 401]


def test_get_single_borrow():

    response = client.get("/api/v1/borrow/1")

    assert response.status_code in [200, 401, 404]