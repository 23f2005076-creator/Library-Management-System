"""Regression tests for the Genre/Language catalog system that replaced
the old hardcoded Python/JS genre and language lists (see
app.services.catalog_service, app.models.genre, app.models.language).

Genre and Language are structurally identical (managed name + is_active
flag), so the shared CRUD/lifecycle cases below are run against both via
a small helper instead of duplicating each case twice - the same reason
catalog_service.py itself is generic rather than two near-copies.

All QA rows created here are cleaned up in a `finally` block so this
suite leaves no trace in the shared dev database it runs against.
"""

import uuid

from tests.conftest import client
from app.database.database import SessionLocal
from app.models.genre import Genre
from app.models.language import Language
from app.models.book import Book

CATALOGS = [
    ("genres", Genre, "genre"),
    ("languages", Language, "language"),
]


def _unique_name(prefix: str) -> str:
    return f"QA {prefix} {uuid.uuid4().hex[:8]}"


def _cleanup_catalog_item(model, item_id):
    db = SessionLocal()
    try:
        item = db.query(model).filter(model.id == item_id).first()
        if item:
            db.delete(item)
            db.commit()
    finally:
        db.close()


def _cleanup_book(book_id):
    db = SessionLocal()
    try:
        book = db.query(Book).filter(Book.id == book_id).first()
        if book:
            db.delete(book)
            db.commit()
    finally:
        db.close()


def _qa_book_payload(**overrides):
    payload = {
        "title": "QA Catalog Book",
        "author": "QA Author",
        "isbn": f"QA-{uuid.uuid4().hex[:12]}",
        "total_copies": 1,
        "available_copies": 1,
    }
    payload.update(overrides)
    return payload


# ---------------------------------------------------------------------
# Shared Genre/Language CRUD + lifecycle
# ---------------------------------------------------------------------

def test_catalog_create_and_appears_in_active_list(librarian_headers):
    for resource, model, _ in CATALOGS:
        name = _unique_name(resource)
        resp = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        assert resp.status_code == 201, resp.text
        item_id = resp.json()["id"]

        try:
            assert resp.json()["is_active"] is True

            listing = client.get(f"/api/v1/{resource}/").json()
            assert any(row["id"] == item_id and row["name"] == name for row in listing)
        finally:
            _cleanup_catalog_item(model, item_id)


def test_catalog_duplicate_rejected(librarian_headers):
    for resource, model, _ in CATALOGS:
        name = _unique_name(resource)
        first = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        item_id = first.json()["id"]

        try:
            dup = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
            assert dup.status_code == 400
        finally:
            _cleanup_catalog_item(model, item_id)


def test_catalog_case_insensitive_duplicate_rejected(librarian_headers):
    for resource, model, _ in CATALOGS:
        name = _unique_name(resource)
        first = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        item_id = first.json()["id"]

        try:
            dup = client.post(
                f"/api/v1/{resource}/",
                headers=librarian_headers,
                json={"name": f"  {name.upper()}  "},
            )
            assert dup.status_code == 400
        finally:
            _cleanup_catalog_item(model, item_id)


def test_catalog_update_rename(librarian_headers):
    for resource, model, _ in CATALOGS:
        name = _unique_name(resource)
        created = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        item_id = created.json()["id"]

        try:
            new_name = _unique_name(f"{resource}-renamed")
            resp = client.put(
                f"/api/v1/{resource}/{item_id}",
                headers=librarian_headers,
                json={"name": new_name},
            )
            assert resp.status_code == 200
            assert resp.json()["name"] == new_name
        finally:
            _cleanup_catalog_item(model, item_id)


def test_catalog_deactivate_hides_from_active_list_then_reactivate_restores(librarian_headers):
    for resource, model, _ in CATALOGS:
        name = _unique_name(resource)
        created = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        item_id = created.json()["id"]

        try:
            deactivated = client.post(
                f"/api/v1/{resource}/{item_id}/deactivate", headers=librarian_headers
            )
            assert deactivated.status_code == 200
            assert deactivated.json()["is_active"] is False

            active_only = client.get(f"/api/v1/{resource}/").json()
            assert not any(row["id"] == item_id for row in active_only)

            include_inactive = client.get(
                f"/api/v1/{resource}/", params={"include_inactive": True}
            ).json()
            assert any(row["id"] == item_id for row in include_inactive)

            reactivated = client.post(
                f"/api/v1/{resource}/{item_id}/reactivate", headers=librarian_headers
            )
            assert reactivated.status_code == 200
            assert reactivated.json()["is_active"] is True

            active_again = client.get(f"/api/v1/{resource}/").json()
            assert any(row["id"] == item_id for row in active_again)
        finally:
            _cleanup_catalog_item(model, item_id)


def test_catalog_delete_unused_succeeds(librarian_headers):
    for resource, _model, _ in CATALOGS:
        name = _unique_name(resource)
        created = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        item_id = created.json()["id"]

        resp = client.delete(f"/api/v1/{resource}/{item_id}", headers=librarian_headers)
        assert resp.status_code == 200

        listing = client.get(f"/api/v1/{resource}/", params={"include_inactive": True}).json()
        assert not any(row["id"] == item_id for row in listing)


def test_catalog_delete_used_by_book_is_rejected(librarian_headers):
    for resource, model, field in CATALOGS:
        name = _unique_name(resource)
        created = client.post(f"/api/v1/{resource}/", headers=librarian_headers, json={"name": name})
        item_id = created.json()["id"]

        book_resp = client.post(
            "/api/v1/books/",
            headers=librarian_headers,
            json=_qa_book_payload(**{f"{field}_id": item_id}),
        )
        assert book_resp.status_code == 200, book_resp.text
        book_id = book_resp.json()["id"]

        try:
            delete = client.delete(f"/api/v1/{resource}/{item_id}", headers=librarian_headers)
            assert delete.status_code == 400
            assert "book" in delete.json()["detail"].lower()

            # Must still be intact and usable after the rejected delete.
            still_active = client.get(f"/api/v1/{resource}/").json()
            assert any(row["id"] == item_id for row in still_active)
        finally:
            _cleanup_book(book_id)
            _cleanup_catalog_item(model, item_id)


def test_catalog_member_cannot_mutate(member_headers):
    for resource, _model, _ in CATALOGS:
        name = _unique_name(resource)
        resp = client.post(f"/api/v1/{resource}/", headers=member_headers, json={"name": name})
        assert resp.status_code == 403


def test_catalog_member_can_read_active_list():
    for resource, _model, _ in CATALOGS:
        resp = client.get(f"/api/v1/{resource}/")
        assert resp.status_code == 200
        assert isinstance(resp.json(), list)


# ---------------------------------------------------------------------
# Book creation/editing against the catalog
# ---------------------------------------------------------------------

def test_book_create_with_valid_genre_and_language(librarian_headers):
    genre_name = _unique_name("genres")
    language_name = _unique_name("languages")
    genre_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": genre_name}
    ).json()["id"]
    language_id = client.post(
        "/api/v1/languages/", headers=librarian_headers, json={"name": language_name}
    ).json()["id"]

    book_id = None
    try:
        resp = client.post(
            "/api/v1/books/",
            headers=librarian_headers,
            json=_qa_book_payload(genre_id=genre_id, language_id=language_id),
        )
        assert resp.status_code == 200, resp.text
        body = resp.json()
        book_id = body["id"]
        assert body["genre"]["id"] == genre_id
        assert body["language"]["id"] == language_id
    finally:
        if book_id:
            _cleanup_book(book_id)
        _cleanup_catalog_item(Genre, genre_id)
        _cleanup_catalog_item(Language, language_id)


def test_book_create_with_nonexistent_genre_id_rejected(librarian_headers):
    resp = client.post(
        "/api/v1/books/",
        headers=librarian_headers,
        json=_qa_book_payload(genre_id=999_999_999),
    )
    assert resp.status_code == 400
    assert "does not exist" in resp.json()["detail"].lower()


def test_book_create_with_inactive_genre_rejected(librarian_headers):
    name = _unique_name("genres")
    genre_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": name}
    ).json()["id"]
    client.post(f"/api/v1/genres/{genre_id}/deactivate", headers=librarian_headers)

    try:
        resp = client.post(
            "/api/v1/books/",
            headers=librarian_headers,
            json=_qa_book_payload(genre_id=genre_id),
        )
        assert resp.status_code == 400
        assert "active" in resp.json()["detail"].lower()
    finally:
        _cleanup_catalog_item(Genre, genre_id)


def test_existing_book_keeps_working_after_its_genre_is_deactivated(librarian_headers):
    name = _unique_name("genres")
    genre_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": name}
    ).json()["id"]

    book_id = client.post(
        "/api/v1/books/",
        headers=librarian_headers,
        json=_qa_book_payload(genre_id=genre_id),
    ).json()["id"]

    try:
        client.post(f"/api/v1/genres/{genre_id}/deactivate", headers=librarian_headers)

        # Viewing the existing book must still work and still show the
        # (now inactive) genre - deactivating must never break it.
        fetched = client.get(f"/api/v1/books/{book_id}")
        assert fetched.status_code == 200
        assert fetched.json()["genre"]["id"] == genre_id
        assert fetched.json()["genre"]["is_active"] is False

        # Saving an edit without touching genre_id must not be rejected
        # just because the genre it already had is now inactive.
        update = client.put(
            f"/api/v1/books/{book_id}",
            headers=librarian_headers,
            json={"genre_id": genre_id, "description": "updated by test"},
        )
        assert update.status_code == 200
        assert update.json()["genre"]["id"] == genre_id
    finally:
        _cleanup_book(book_id)
        _cleanup_catalog_item(Genre, genre_id)


def test_book_update_cannot_newly_assign_a_different_inactive_genre(librarian_headers):
    keep_name = _unique_name("genres")
    keep_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": keep_name}
    ).json()["id"]

    other_name = _unique_name("genres")
    other_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": other_name}
    ).json()["id"]
    client.post(f"/api/v1/genres/{other_id}/deactivate", headers=librarian_headers)

    book_id = client.post(
        "/api/v1/books/",
        headers=librarian_headers,
        json=_qa_book_payload(genre_id=keep_id),
    ).json()["id"]

    try:
        resp = client.put(
            f"/api/v1/books/{book_id}",
            headers=librarian_headers,
            json={"genre_id": other_id},
        )
        assert resp.status_code == 400
    finally:
        _cleanup_book(book_id)
        _cleanup_catalog_item(Genre, keep_id)
        _cleanup_catalog_item(Genre, other_id)


# ---------------------------------------------------------------------
# Search / filter backward compatibility (?genre=Name / ?language=Name)
# ---------------------------------------------------------------------

def test_search_by_genre_name_finds_book(librarian_headers):
    genre_name = _unique_name("SearchGenre")
    genre_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": genre_name}
    ).json()["id"]

    book_id = client.post(
        "/api/v1/books/",
        headers=librarian_headers,
        json=_qa_book_payload(title="QA Searchable Book", genre_id=genre_id),
    ).json()["id"]

    try:
        resp = client.get("/api/v1/books", params={"genre": genre_name})
        assert resp.status_code == 200
        items = resp.json()["items"]
        assert any(b["id"] == book_id for b in items)
    finally:
        _cleanup_book(book_id)
        _cleanup_catalog_item(Genre, genre_id)


def test_search_by_language_name_finds_book(librarian_headers):
    language_name = _unique_name("SearchLanguage")
    language_id = client.post(
        "/api/v1/languages/", headers=librarian_headers, json={"name": language_name}
    ).json()["id"]

    book_id = client.post(
        "/api/v1/books/",
        headers=librarian_headers,
        json=_qa_book_payload(title="QA Searchable Book 2", language_id=language_id),
    ).json()["id"]

    try:
        resp = client.get("/api/v1/books", params={"language": language_name})
        assert resp.status_code == 200
        items = resp.json()["items"]
        assert any(b["id"] == book_id for b in items)
    finally:
        _cleanup_book(book_id)
        _cleanup_catalog_item(Language, language_id)


# ---------------------------------------------------------------------
# Analytics genre grouping
# ---------------------------------------------------------------------

def test_admin_analytics_top_genres_reflects_new_catalog(admin_headers):
    resp = client.get("/api/v1/dashboard/admin/analytics", headers=admin_headers)
    assert resp.status_code == 200

    top_genres = resp.json()["top_genres"]
    assert top_genres["basis"] in ("borrowed", "inventory")
    assert isinstance(top_genres["items"], list)


def test_categories_endpoint_lists_active_genres_with_book_counts(librarian_headers):
    genre_name = _unique_name("CategoryGenre")
    genre_id = client.post(
        "/api/v1/genres/", headers=librarian_headers, json={"name": genre_name}
    ).json()["id"]

    book_id = client.post(
        "/api/v1/books/",
        headers=librarian_headers,
        json=_qa_book_payload(genre_id=genre_id),
    ).json()["id"]

    try:
        resp = client.get("/api/v1/books/categories")
        assert resp.status_code == 200
        row = next((c for c in resp.json() if c["name"] == genre_name), None)
        assert row is not None
        assert row["count"] == 1
    finally:
        _cleanup_book(book_id)
        _cleanup_catalog_item(Genre, genre_id)
