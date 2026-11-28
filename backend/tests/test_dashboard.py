from .conftest import client


def test_public_stats():

    response = client.get(
        "/api/v1/dashboard/public-stats"
    )

    assert response.status_code == 200

    data = response.json()

    assert "books" in data
    assert "members" in data
    assert "borrowed" in data
    assert "available" in data
    assert "categories" in data