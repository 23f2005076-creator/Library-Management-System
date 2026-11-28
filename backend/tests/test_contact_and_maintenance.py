"""Regression tests for the Contact Message system (member/librarian ->
admin support inbox) and Maintenance Mode (backend-enforced circulation
pause), added alongside the System Admin/Code Complete data cleanup.

These run against the live dev database (see tests/conftest.py), so
every test that creates data cleans it up, and every test that toggles
Settings.maintenance_mode restores it to what it was before.
"""

import uuid

from tests.conftest import client
from app.database.database import SessionLocal
from app.models.contact_message import ContactMessage
from app.models.notification import Notification
from app.models.user import User
from app.models.borrow import Borrow


def _cleanup_message(message_id):
    db = SessionLocal()
    try:
        m = db.query(ContactMessage).filter(ContactMessage.id == message_id).first()
        if m:
            db.delete(m)
            db.commit()
    finally:
        db.close()


def _cleanup_contact_notifications():
    db = SessionLocal()
    try:
        db.query(Notification).filter(Notification.title == "New Contact Message").delete()
        db.commit()
    finally:
        db.close()


def _set_maintenance(admin_headers, value):
    current = client.get("/api/v1/settings/", headers=admin_headers).json()
    current["maintenance_mode"] = value
    resp = client.put("/api/v1/settings/", headers=admin_headers, json=current)
    assert resp.status_code == 200
    return resp.json()


# ---------------------------------------------------------------------
# Contact Messages
# ---------------------------------------------------------------------

def test_member_can_create_contact_message(member_headers):
    resp = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Member Subject", "category": "bug_report", "message": "QA body"},
    )
    assert resp.status_code == 201, resp.text
    body = resp.json()
    assert body["subject"] == "QA Member Subject"
    assert body["is_read"] is False

    _cleanup_message(body["id"])
    _cleanup_contact_notifications()


def test_librarian_can_create_contact_message(librarian_headers):
    resp = client.post(
        "/api/v1/contact/",
        headers=librarian_headers,
        json={"subject": "QA Librarian Subject", "category": "account_issue", "message": "QA body"},
    )
    assert resp.status_code == 201, resp.text

    _cleanup_message(resp.json()["id"])
    _cleanup_contact_notifications()


def test_admin_cannot_create_contact_message(admin_headers):
    resp = client.post(
        "/api/v1/contact/",
        headers=admin_headers,
        json={"subject": "QA Admin Subject", "category": "other", "message": "QA body"},
    )
    assert resp.status_code == 403


def test_contact_message_requires_subject_and_message(member_headers):
    empty_subject = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "  ", "category": "other", "message": "QA body"},
    )
    assert empty_subject.status_code == 422

    empty_message = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Subject", "category": "other", "message": "   "},
    )
    assert empty_message.status_code == 422


def test_member_cannot_access_admin_inbox_or_delete(member_headers):
    resp = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Ownership Subject", "category": "other", "message": "QA body"},
    )
    message_id = resp.json()["id"]

    try:
        listing = client.get("/api/v1/contact/", headers=member_headers)
        assert listing.status_code == 403

        detail = client.get(f"/api/v1/contact/{message_id}", headers=member_headers)
        assert detail.status_code == 403

        delete = client.delete(f"/api/v1/contact/{message_id}", headers=member_headers)
        assert delete.status_code == 403
    finally:
        _cleanup_message(message_id)
        _cleanup_contact_notifications()


def test_member_sees_only_own_messages_in_mine(member_headers, librarian_headers):
    member_msg = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Mine Member", "category": "other", "message": "QA body"},
    ).json()

    librarian_msg = client.post(
        "/api/v1/contact/",
        headers=librarian_headers,
        json={"subject": "QA Mine Librarian", "category": "other", "message": "QA body"},
    ).json()

    try:
        mine = client.get("/api/v1/contact/mine", headers=member_headers).json()
        subjects = [m["subject"] for m in mine]

        assert "QA Mine Member" in subjects
        assert "QA Mine Librarian" not in subjects
    finally:
        _cleanup_message(member_msg["id"])
        _cleanup_message(librarian_msg["id"])
        _cleanup_contact_notifications()


def test_admin_reading_message_marks_it_read_and_updates_unread_count(member_headers, admin_headers):
    created = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Read Flow", "category": "other", "message": "QA body"},
    ).json()
    message_id = created["id"]

    try:
        before = client.get("/api/v1/contact/unread-count", headers=admin_headers).json()

        opened = client.get(f"/api/v1/contact/{message_id}", headers=admin_headers)
        assert opened.status_code == 200
        assert opened.json()["is_read"] is True
        assert opened.json()["read_at"] is not None

        after = client.get("/api/v1/contact/unread-count", headers=admin_headers).json()
        assert after["unread"] == before["unread"] - 1

        # mark-unread reverses it and restores the count
        unread_again = client.post(f"/api/v1/contact/{message_id}/mark-unread", headers=admin_headers)
        assert unread_again.status_code == 200
        assert unread_again.json()["is_read"] is False

        restored = client.get("/api/v1/contact/unread-count", headers=admin_headers).json()
        assert restored["unread"] == before["unread"]
    finally:
        _cleanup_message(message_id)
        _cleanup_contact_notifications()


def test_admin_can_delete_message(member_headers, admin_headers):
    created = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Delete Flow", "category": "other", "message": "QA body"},
    ).json()
    message_id = created["id"]

    delete = client.delete(f"/api/v1/contact/{message_id}", headers=admin_headers)
    assert delete.status_code == 200

    gone = client.get(f"/api/v1/contact/{message_id}", headers=admin_headers)
    assert gone.status_code == 404

    _cleanup_contact_notifications()


def test_new_contact_message_notifies_all_admins(member_headers, admin_headers):
    db = SessionLocal()
    admin_ids = [u.id for u in db.query(User).filter(User.role == "admin").all()]
    db.close()

    created = client.post(
        "/api/v1/contact/",
        headers=member_headers,
        json={"subject": "QA Notify Admins", "category": "other", "message": "QA body"},
    ).json()

    try:
        db = SessionLocal()
        notified_admin_ids = {
            n.user_id
            for n in db.query(Notification).filter(Notification.title == "New Contact Message").all()
        }
        db.close()

        assert set(admin_ids).issubset(notified_admin_ids)
    finally:
        _cleanup_message(created["id"])
        _cleanup_contact_notifications()


# ---------------------------------------------------------------------
# Maintenance Mode
# ---------------------------------------------------------------------

def test_admin_can_enable_and_disable_maintenance_mode(admin_headers):
    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]

    try:
        enabled = _set_maintenance(admin_headers, True)
        assert enabled["maintenance_mode"] is True

        public = client.get("/api/v1/settings/public").json()
        assert public["maintenance_mode"] is True

        disabled = _set_maintenance(admin_headers, False)
        assert disabled["maintenance_mode"] is False
    finally:
        _set_maintenance(admin_headers, original)


def test_maintenance_mode_persists_in_database(admin_headers):
    """Not stored in React state/localStorage - reading it back from a
    fresh DB query (bypassing any request-level caching) proves it's
    actually persisted, which is what "survives a restart" depends on.
    """

    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]

    try:
        _set_maintenance(admin_headers, True)

        db = SessionLocal()
        from app.models.settings import Settings
        row = db.query(Settings).first()
        stored_value = row.maintenance_mode
        db.close()

        assert stored_value is True
    finally:
        _set_maintenance(admin_headers, original)


def test_non_admin_cannot_toggle_maintenance_mode(member_headers, librarian_headers, admin_headers):
    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]
    payload = {**client.get("/api/v1/settings/", headers=admin_headers).json(), "maintenance_mode": True}

    member_resp = client.put("/api/v1/settings/", headers=member_headers, json=payload)
    assert member_resp.status_code == 403

    librarian_resp = client.put("/api/v1/settings/", headers=librarian_headers, json=payload)
    assert librarian_resp.status_code == 403

    # Confirm neither attempt actually changed anything.
    unchanged = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]
    assert unchanged == original


def _register_and_login_qa_member(prefix):
    email = f"qa.{prefix}.{uuid.uuid4().hex[:8]}@example.com"
    register = client.post(
        "/api/v1/auth/register",
        json={"full_name": f"QA {prefix} Tester", "email": email, "password": "QaTest12345!"},
    )
    assert register.status_code == 201

    login = client.post("/api/v1/auth/login", json={"email": email, "password": "QaTest12345!"})
    assert login.status_code == 200

    qa_user_id = register.json()["id"]
    qa_headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    return qa_user_id, qa_headers


def _cleanup_qa_member(qa_user_id):
    db = SessionLocal()
    db.query(Borrow).filter(Borrow.user_id == qa_user_id).delete()
    user = db.query(User).filter(User.id == qa_user_id).first()
    if user:
        db.delete(user)
    db.commit()
    db.close()


def test_maintenance_mode_rejects_member_and_librarian_login(admin_headers):
    """Not just "new circulation paused" - members/librarians cannot sign
    in at all while maintenance is on. Admin login must keep working,
    otherwise turning maintenance on would lock the admin out of turning
    it back off.
    """

    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]

    qa_user_id, _ = _register_and_login_qa_member("loginblock")

    try:
        _set_maintenance(admin_headers, True)

        blocked_login = client.post(
            "/api/v1/auth/login",
            json={"email": f"nonexistent-check-only@example.com", "password": "x"},
        )
        # Wrong credentials still 401 regardless of maintenance - the
        # real assertion is the *correct*-credentials case below.
        assert blocked_login.status_code == 401

        member_login = client.post(
            "/api/v1/auth/login", json={"email": "arin1@gmail.com", "password": "20042004"}
        )
        assert member_login.status_code == 401
        assert "maintenance" in member_login.json()["detail"].lower()

        librarian_login = client.post(
            "/api/v1/auth/login", json={"email": "librarian@gmail.com", "password": "20042004"}
        )
        assert librarian_login.status_code == 401
        assert "maintenance" in librarian_login.json()["detail"].lower()

        admin_login = client.post(
            "/api/v1/auth/login", json={"email": "admin@gmail.com", "password": "20042004"}
        )
        assert admin_login.status_code == 200
    finally:
        _set_maintenance(admin_headers, original)
        _cleanup_qa_member(qa_user_id)


def test_maintenance_mode_force_logs_out_an_already_signed_in_member(admin_headers, member_headers):
    """A member already holding a valid token before maintenance turned
    on must be rejected on their very next authenticated request - not
    just blocked from logging in again.
    """

    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]

    # member_headers was obtained *before* maintenance is enabled below,
    # simulating someone already logged in when it flips on.
    pre_maintenance_check = client.get("/api/v1/borrow/current", headers=member_headers)
    assert pre_maintenance_check.status_code == 200

    try:
        _set_maintenance(admin_headers, True)

        after = client.get("/api/v1/borrow/current", headers=member_headers)
        assert after.status_code == 401
        assert "maintenance" in after.json()["detail"].lower()
    finally:
        _set_maintenance(admin_headers, original)


def test_maintenance_mode_force_logs_out_an_already_signed_in_librarian(admin_headers, librarian_headers):
    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]

    pre_maintenance_check = client.get("/api/v1/genres/", headers=librarian_headers)
    assert pre_maintenance_check.status_code == 200

    try:
        _set_maintenance(admin_headers, True)

        # POST /genres/ requires auth (unlike the public GET), so this
        # proves the session itself is dead, not just permission-checked.
        after = client.post(
            "/api/v1/genres/", headers=librarian_headers, json={"name": "QA Should Be Rejected"}
        )
        assert after.status_code == 401
        assert "maintenance" in after.json()["detail"].lower()
    finally:
        _set_maintenance(admin_headers, original)


def test_maintenance_mode_does_not_affect_admin_session(admin_headers):
    original = client.get("/api/v1/settings/", headers=admin_headers).json()["maintenance_mode"]

    try:
        _set_maintenance(admin_headers, True)

        # Admin's own existing session and fresh logins both keep working.
        still_works = client.get("/api/v1/settings/", headers=admin_headers)
        assert still_works.status_code == 200

        relogin = client.post(
            "/api/v1/auth/login", json={"email": "admin@gmail.com", "password": "20042004"}
        )
        assert relogin.status_code == 200
    finally:
        _set_maintenance(admin_headers, original)
