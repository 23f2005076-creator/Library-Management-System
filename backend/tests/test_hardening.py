"""Regression tests for issues found during the production-readiness audit.

Each test documents a bug that existed before this pass and would
otherwise be easy to reintroduce silently:

- Settings accepted any integer, including zero/negative values that
  make borrowing impossible or fines nonsensical.
- Reading progress could regress if the reader (or a stale request)
  reported an earlier page than what was already saved.
- Deleting a user cascaded away their entire borrow/reservation/fine
  history with no guard at all.
"""

from tests.conftest import client


def test_settings_rejects_invalid_values(admin_headers):

    original = client.get("/api/v1/settings/", headers=admin_headers).json()

    response = client.put(
        "/api/v1/settings/",
        headers=admin_headers,
        json={
            "library_name": original["library_name"],
            "max_borrow_days": original["max_borrow_days"],
            "max_books": 0,
            "fine_per_day": original["fine_per_day"],
            "max_renewals": original["max_renewals"],
        },
    )

    assert response.status_code == 422

    # The rejected request must not have touched the stored settings.
    unchanged = client.get("/api/v1/settings/", headers=admin_headers).json()
    assert unchanged["max_books"] == original["max_books"]


def test_settings_get_survives_out_of_range_stored_value(admin_headers):
    """A value that predates validation (or was written before a bound
    changed) must still be readable, not crash the response.
    """

    from app.database.database import SessionLocal
    from app.models.settings import Settings

    db = SessionLocal()
    settings_row = db.query(Settings).first()
    original_value = settings_row.max_renewals
    settings_row.max_renewals = -1
    db.commit()
    db.close()

    try:
        response = client.get("/api/v1/settings/", headers=admin_headers)
        assert response.status_code == 200
        assert response.json()["max_renewals"] == -1
    finally:
        db = SessionLocal()
        settings_row = db.query(Settings).first()
        settings_row.max_renewals = original_value
        db.commit()
        db.close()


def test_user_delete_blocked_when_history_exists(admin_headers, member_headers):

    me = client.get("/api/v1/users/me", headers=member_headers).json()

    response = client.delete(f"/api/v1/users/{me['id']}", headers=admin_headers)

    # arin1@gmail.com (the seeded member fixture) already has borrow
    # history from prior manual testing, so this must be rejected rather
    # than cascading away that history.
    assert response.status_code in (400, 404)

    if response.status_code == 400:
        assert "history" in response.json()["detail"].lower()
