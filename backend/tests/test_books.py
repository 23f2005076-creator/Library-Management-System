from .conftest import client


def test_get_books():

    response = client.get("/api/v1/books")

    assert response.status_code == 200

    data = response.json()

    assert isinstance(data["items"], list)
    assert "total" in data


def test_get_categories():

    response = client.get("/api/v1/books/categories")

    assert response.status_code == 200
    assert isinstance(response.json(), list)


def test_search_books():

    response = client.get(
        "/api/v1/books",
        params={
            "title": "Python"
        }
    )

    assert response.status_code == 200