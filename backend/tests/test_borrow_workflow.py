"""Regression tests for the full circulation state machine (see
app/services/borrow_service.py's module docstring):

    PENDING_APPROVAL -> APPROVED -> BORROWED -> RETURNED/LOST/DAMAGED
                      \\-> REJECTED   \\-> CANCELLED

Both physical and e-book borrows now require librarian approval - the
member NEVER gets the book immediately from a member-initiated
request. A staff-issued walk-in checkout (borrow_book) is the one path
that skips straight to BORROWED, since a librarian handing the book
over (or granting e-book access) in person *is* the approval.

Runs against the live dev database - every test cleans up the QA rows
(and disposable QA users) it creates.
"""

import uuid

from tests.conftest import client
from app.database.database import SessionLocal
from app.models.book import Book
from app.models.borrow import Borrow
from app.models.user import User
from app.models.reservation import Reservation

PHYSICAL_BOOK_ID = 2  # "Clean Architecture" - physical only, 12/12
# is_premium=True is deliberate: a free e-book skips the borrow/access
# check entirely by design (see reading_service._has_ebook_access), so
# testing "access requires approval" needs a premium title or the
# check being tested is bypassed before it's ever reached.
EBOOK_BOOK_ID = 6     # "Atomic Habits" - is_ebook=True, is_premium=True, 20/20


def _register_and_login(prefix):
    email = f"qa.{prefix}.{uuid.uuid4().hex[:8]}@example.com"
    register = client.post(
        "/api/v1/auth/register",
        json={"full_name": f"QA {prefix}", "email": email, "password": "QaTest12345!"},
    )
    assert register.status_code == 201, register.text

    login = client.post("/api/v1/auth/login", json={"email": email, "password": "QaTest12345!"})
    assert login.status_code == 200

    user_id = register.json()["id"]
    membership_id = register.json()["membership_id"]
    headers = {"Authorization": f"Bearer {login.json()['access_token']}"}
    return user_id, membership_id, headers


def _cleanup_qa_user(user_id):
    db = SessionLocal()
    db.query(Borrow).filter(Borrow.user_id == user_id).delete()
    db.query(Reservation).filter(Reservation.user_id == user_id).delete()
    user = db.query(User).filter(User.id == user_id).first()
    if user:
        db.delete(user)
    db.commit()
    db.close()


def _book_copies(book_id):
    db = SessionLocal()
    book = db.query(Book).filter(Book.id == book_id).first()
    result = (book.available_copies, book.total_copies)
    db.close()
    return result


def _restore_copies(book_id, available):
    db = SessionLocal()
    book = db.query(Book).filter(Book.id == book_id).first()
    book.available_copies = available
    db.commit()
    db.close()


def _delete_borrow(borrow_id):
    db = SessionLocal()
    b = db.query(Borrow).filter(Borrow.id == borrow_id).first()
    if b:
        db.delete(b)
        db.commit()
    db.close()


# ---------------------------------------------------------------------
# Member can never borrow directly - physical or e-book
# ---------------------------------------------------------------------

def test_member_cannot_directly_issue_physical_book(member_headers):
    resp = client.post(
        "/api/v1/borrow/",
        headers=member_headers,
        json={"book_id": PHYSICAL_BOOK_ID, "user_id": 2, "borrow_type": "physical"},
    )
    assert resp.status_code == 403


def test_member_cannot_directly_issue_ebook(member_headers):
    resp = client.post(
        "/api/v1/borrow/",
        headers=member_headers,
        json={"book_id": EBOOK_BOOK_ID, "user_id": 2, "borrow_type": "ebook"},
    )
    assert resp.status_code == 403


def test_librarian_can_directly_issue_either_type(librarian_headers):
    """The one path that skips the whole approval workflow - a staff
    member handing the book over (or granting access) in person.
    """
    physical_user, _, _ = _register_and_login("issuephys")
    ebook_user, _, _ = _register_and_login("issueebook")
    before_phys, _ = _book_copies(PHYSICAL_BOOK_ID)
    before_ebook, _ = _book_copies(EBOOK_BOOK_ID)

    try:
        phys = client.post(
            "/api/v1/borrow/",
            headers=librarian_headers,
            json={"book_id": PHYSICAL_BOOK_ID, "user_id": physical_user, "borrow_type": "physical"},
        )
        assert phys.status_code == 201, phys.text
        assert phys.json()["status"] == "borrowed"
        assert phys.json()["borrow_type"] == "physical"

        after_phys, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert after_phys == before_phys - 1

        ebook = client.post(
            "/api/v1/borrow/",
            headers=librarian_headers,
            json={"book_id": EBOOK_BOOK_ID, "user_id": ebook_user, "borrow_type": "ebook"},
        )
        assert ebook.status_code == 201, ebook.text
        assert ebook.json()["status"] == "borrowed"

        after_ebook, _ = _book_copies(EBOOK_BOOK_ID)
        assert after_ebook == before_ebook  # e-books never touch inventory
    finally:
        _cleanup_qa_user(physical_user)
        _cleanup_qa_user(ebook_user)
        _restore_copies(PHYSICAL_BOOK_ID, before_phys)


# ---------------------------------------------------------------------
# Member request -> PENDING_APPROVAL, nothing granted yet
# ---------------------------------------------------------------------

def test_request_physical_borrow_creates_pending_row_without_touching_inventory(member_headers):
    before_available, _ = _book_copies(PHYSICAL_BOOK_ID)

    resp = client.post(
        "/api/v1/borrow/request",
        headers=member_headers,
        json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"},
    )

    try:
        assert resp.status_code == 201, resp.text
        body = resp.json()
        assert body["status"] == "pending_approval"
        assert body["borrow_type"] == "physical"
        assert body["due_date"] is None

        after_available, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert after_available == before_available
    finally:
        _delete_borrow(resp.json()["id"])


def test_request_ebook_borrow_grants_no_reading_access_until_approved(member_headers):
    resp = client.post(
        "/api/v1/borrow/request",
        headers=member_headers,
        json={"book_id": EBOOK_BOOK_ID, "borrow_type": "ebook"},
    )

    try:
        assert resp.status_code == 201, resp.text
        assert resp.json()["status"] == "pending_approval"

        # Not yet approved - the reader must refuse access.
        page = client.get(f"/api/v1/reading/{EBOOK_BOOK_ID}/content/1", headers=member_headers)
        assert page.status_code == 403
    finally:
        _delete_borrow(resp.json()["id"])


def test_duplicate_borrow_request_rejected(member_headers):
    first = client.post(
        "/api/v1/borrow/request",
        headers=member_headers,
        json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"},
    )
    assert first.status_code == 201

    try:
        second = client.post(
            "/api/v1/borrow/request",
            headers=member_headers,
            json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"},
        )
        assert second.status_code == 400
        assert "already" in second.json()["detail"].lower()
    finally:
        _delete_borrow(first.json()["id"])


def test_request_physical_borrow_when_no_copies_available_tells_member_to_reserve(member_headers):
    db = SessionLocal()
    book = db.query(Book).filter(Book.id == PHYSICAL_BOOK_ID).first()
    original_available = book.available_copies
    book.available_copies = 0
    db.commit()
    db.close()

    try:
        resp = client.post(
            "/api/v1/borrow/request",
            headers=member_headers,
            json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"},
        )
        assert resp.status_code == 400
        assert "reserve" in resp.json()["detail"].lower()
    finally:
        _restore_copies(PHYSICAL_BOOK_ID, original_available)


def test_request_ebook_type_rejected_for_physical_only_book(member_headers):
    resp = client.post(
        "/api/v1/borrow/request",
        headers=member_headers,
        json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "ebook"},
    )
    assert resp.status_code == 400
    assert "e-book" in resp.json()["detail"].lower()


def test_archived_book_cannot_receive_new_borrow_request(librarian_headers, member_headers):
    archive = client.post(f"/api/v1/books/{PHYSICAL_BOOK_ID}/archive", headers=librarian_headers)
    assert archive.status_code == 200

    try:
        resp = client.post(
            "/api/v1/borrow/request",
            headers=member_headers,
            json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"},
        )
        assert resp.status_code == 400
        assert "no longer available" in resp.json()["detail"].lower()
    finally:
        client.post(f"/api/v1/books/{PHYSICAL_BOOK_ID}/unarchive", headers=librarian_headers)


# ---------------------------------------------------------------------
# Approval: physical -> APPROVED (awaiting collection); e-book -> BORROWED
# ---------------------------------------------------------------------

def test_approve_physical_request_goes_to_approved_not_borrowed(librarian_headers):
    """The state the user's spec explicitly calls out: approval commits
    the copy and due date but does NOT yet mark it BORROWED - that only
    happens once the librarian confirms the member actually collected it.
    """
    user_id, _, headers = _register_and_login("approvephys")
    before_available, _ = _book_copies(PHYSICAL_BOOK_ID)

    request = client.post(
        "/api/v1/borrow/request", headers=headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
    ).json()

    try:
        approve = client.put(f"/api/v1/borrow/{request['id']}/approve", headers=librarian_headers)
        assert approve.status_code == 200, approve.text
        body = approve.json()
        assert body["status"] == "approved"
        assert body["due_date"] is not None

        after_available, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert after_available == before_available - 1

        # Confirm collection -> BORROWED, no further inventory change.
        collect = client.put(f"/api/v1/borrow/{request['id']}/confirm-collection", headers=librarian_headers)
        assert collect.status_code == 200
        assert collect.json()["status"] == "borrowed"

        still_after_available, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert still_after_available == before_available - 1
    finally:
        _cleanup_qa_user(user_id)
        _restore_copies(PHYSICAL_BOOK_ID, before_available)


def test_confirm_collection_rejected_before_approval(librarian_headers, member_headers):
    request = client.post(
        "/api/v1/borrow/request", headers=member_headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
    ).json()

    try:
        resp = client.put(f"/api/v1/borrow/{request['id']}/confirm-collection", headers=librarian_headers)
        assert resp.status_code == 400
    finally:
        _delete_borrow(request["id"])


def test_approve_ebook_request_grants_immediate_reading_access(librarian_headers):
    user_id, _, headers = _register_and_login("approveebook")

    request = client.post(
        "/api/v1/borrow/request", headers=headers, json={"book_id": EBOOK_BOOK_ID, "borrow_type": "ebook"}
    ).json()

    try:
        approve = client.put(f"/api/v1/borrow/{request['id']}/approve", headers=librarian_headers)
        assert approve.status_code == 200, approve.text
        # E-book approval skips APPROVED entirely - straight to BORROWED,
        # there's no physical hand-off to wait for.
        assert approve.json()["status"] == "borrowed"

        page = client.get(f"/api/v1/reading/{EBOOK_BOOK_ID}/content/1", headers=headers)
        assert page.status_code == 200
    finally:
        _cleanup_qa_user(user_id)


def test_reject_borrow_request_leaves_inventory_untouched(librarian_headers, member_headers):
    before_available, _ = _book_copies(PHYSICAL_BOOK_ID)

    request = client.post(
        "/api/v1/borrow/request", headers=member_headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
    ).json()

    try:
        reject = client.put(f"/api/v1/borrow/{request['id']}/reject", headers=librarian_headers)
        assert reject.status_code == 200
        assert reject.json()["status"] == "rejected"

        after_available, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert after_available == before_available
    finally:
        _delete_borrow(request["id"])


def test_member_cannot_approve_reject_or_confirm_own_request(member_headers):
    request = client.post(
        "/api/v1/borrow/request", headers=member_headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
    ).json()

    try:
        assert client.put(f"/api/v1/borrow/{request['id']}/approve", headers=member_headers).status_code == 403
        assert client.put(f"/api/v1/borrow/{request['id']}/reject", headers=member_headers).status_code == 403
        assert client.put(f"/api/v1/borrow/{request['id']}/confirm-collection", headers=member_headers).status_code == 403
    finally:
        _delete_borrow(request["id"])


def test_two_members_request_last_copy_only_one_approval_succeeds(librarian_headers):
    db = SessionLocal()
    book = db.query(Book).filter(Book.id == PHYSICAL_BOOK_ID).first()
    original_available = book.available_copies
    book.available_copies = 1
    db.commit()
    db.close()

    user_a, _, headers_a = _register_and_login("racea")
    user_b, _, headers_b = _register_and_login("raceb")

    try:
        req_a = client.post("/api/v1/borrow/request", headers=headers_a, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"})
        req_b = client.post("/api/v1/borrow/request", headers=headers_b, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"})
        assert req_a.status_code == 201
        assert req_b.status_code == 201

        approve_a = client.put(f"/api/v1/borrow/{req_a.json()['id']}/approve", headers=librarian_headers)
        assert approve_a.status_code == 200

        approve_b = client.put(f"/api/v1/borrow/{req_b.json()['id']}/approve", headers=librarian_headers)
        assert approve_b.status_code == 400

        still_pending = client.get(f"/api/v1/borrow/{req_b.json()['id']}", headers=librarian_headers)
        assert still_pending.json()["status"] == "pending_approval"
    finally:
        _cleanup_qa_user(user_a)
        _cleanup_qa_user(user_b)
        _restore_copies(PHYSICAL_BOOK_ID, original_available)


# ---------------------------------------------------------------------
# Cancelling an approved-but-uncollected physical request
# ---------------------------------------------------------------------

def test_cancel_approved_borrow_restores_copy_and_notifies_waitlist(librarian_headers):
    db = SessionLocal()
    book = db.query(Book).filter(Book.id == PHYSICAL_BOOK_ID).first()
    original_available = book.available_copies
    book.available_copies = 1
    db.commit()
    db.close()

    collector_id, _, collector_headers = _register_and_login("nevercollected")
    waiter_id, _, waiter_headers = _register_and_login("waitingqueue")

    try:
        request = client.post(
            "/api/v1/borrow/request", headers=collector_headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
        ).json()
        client.put(f"/api/v1/borrow/{request['id']}/approve", headers=librarian_headers)

        # No copies left now - waiter must reserve, not request.
        reservation = client.post(
            "/api/v1/reservations/", headers=waiter_headers, json={"book_id": PHYSICAL_BOOK_ID, "user_id": waiter_id}
        )
        assert reservation.status_code == 201

        cancel = client.put(f"/api/v1/borrow/{request['id']}/cancel-approved", headers=librarian_headers)
        assert cancel.status_code == 200
        assert cancel.json()["status"] == "cancelled"

        after_available, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert after_available == 1  # restored, then immediately re-earmarked for the waiter

        mine = client.get("/api/v1/reservations/me", headers=waiter_headers).json()
        fulfilled = next(r for r in mine if r["id"] == reservation.json()["id"])
        assert fulfilled["status"] == "approved"
    finally:
        _cleanup_qa_user(collector_id)
        _cleanup_qa_user(waiter_id)
        _restore_copies(PHYSICAL_BOOK_ID, original_available)


# ---------------------------------------------------------------------
# Returns: physical is librarian-only, e-book is member-direct
# ---------------------------------------------------------------------

def test_member_cannot_directly_return_physical_book(librarian_headers, member_headers):
    user_id, _, headers = _register_and_login("directreturn")
    before_available, _ = _book_copies(PHYSICAL_BOOK_ID)

    borrow = client.post(
        "/api/v1/borrow/", headers=librarian_headers, json={"book_id": PHYSICAL_BOOK_ID, "user_id": user_id, "borrow_type": "physical"}
    ).json()

    try:
        resp = client.put(f"/api/v1/borrow/return/{borrow['id']}", headers=headers)
        assert resp.status_code == 400
    finally:
        client.put(f"/api/v1/borrow/return/{borrow['id']}", headers=librarian_headers)
        _cleanup_qa_user(user_id)
        _restore_copies(PHYSICAL_BOOK_ID, before_available)


def test_librarian_processes_physical_return_and_available_copies_increase(librarian_headers):
    user_id, _, headers = _register_and_login("libreturn")
    before_available, _ = _book_copies(PHYSICAL_BOOK_ID)

    borrow = client.post(
        "/api/v1/borrow/", headers=librarian_headers, json={"book_id": PHYSICAL_BOOK_ID, "user_id": user_id, "borrow_type": "physical"}
    ).json()

    try:
        process = client.put(f"/api/v1/borrow/return/{borrow['id']}", headers=librarian_headers)
        assert process.status_code == 200
        assert process.json()["status"] == "returned"

        after_available, _ = _book_copies(PHYSICAL_BOOK_ID)
        assert after_available == before_available
    finally:
        _cleanup_qa_user(user_id)


def test_ebook_return_is_direct_by_member_and_removes_reading_access(librarian_headers):
    user_id, _, headers = _register_and_login("ebookreturn")

    borrow = client.post(
        "/api/v1/borrow/", headers=librarian_headers, json={"book_id": EBOOK_BOOK_ID, "user_id": user_id, "borrow_type": "ebook"}
    ).json()

    try:
        page_before = client.get(f"/api/v1/reading/{EBOOK_BOOK_ID}/content/1", headers=headers)
        assert page_before.status_code == 200

        ret = client.put(f"/api/v1/borrow/return/{borrow['id']}", headers=headers)
        assert ret.status_code == 200
        assert ret.json()["status"] == "returned"

        page_after = client.get(f"/api/v1/reading/{EBOOK_BOOK_ID}/content/1", headers=headers)
        assert page_after.status_code == 403
    finally:
        _cleanup_qa_user(user_id)


def test_physical_borrow_does_not_grant_ebook_access_for_dual_format_book(librarian_headers):
    """A book can offer both formats independently - holding the
    physical copy of a book that also has an e-book edition must not
    grant reading access on its own.
    """
    user_id, _, headers = _register_and_login("physnotebook")

    borrow = client.post(
        "/api/v1/borrow/", headers=librarian_headers, json={"book_id": EBOOK_BOOK_ID, "user_id": user_id, "borrow_type": "physical"}
    ).json()

    try:
        page = client.get(f"/api/v1/reading/{EBOOK_BOOK_ID}/content/1", headers=headers)
        assert page.status_code == 403
    finally:
        client.put(f"/api/v1/borrow/return/{borrow['id']}", headers=librarian_headers)
        _cleanup_qa_user(user_id)


# ---------------------------------------------------------------------
# Reservations: FIFO ordering + automatic fulfillment
# ---------------------------------------------------------------------

def test_reservation_queue_fifo_order_and_auto_fulfillment(librarian_headers):
    db = SessionLocal()
    book = db.query(Book).filter(Book.id == PHYSICAL_BOOK_ID).first()
    original_available = book.available_copies
    book.available_copies = 1
    db.commit()
    db.close()

    holder_id, _, holder_headers = _register_and_login("holder")
    a_id, _, a_headers = _register_and_login("resA")
    b_id, _, b_headers = _register_and_login("resB")
    c_id, _, c_headers = _register_and_login("resC")

    borrow_id = None

    try:
        borrow = client.post(
            "/api/v1/borrow/", headers=librarian_headers,
            json={"book_id": PHYSICAL_BOOK_ID, "user_id": holder_id, "borrow_type": "physical"},
        )
        assert borrow.status_code == 201
        borrow_id = borrow.json()["id"]

        res_a = client.post("/api/v1/reservations/", headers=a_headers, json={"book_id": PHYSICAL_BOOK_ID, "user_id": a_id})
        res_b = client.post("/api/v1/reservations/", headers=b_headers, json={"book_id": PHYSICAL_BOOK_ID, "user_id": b_id})
        res_c = client.post("/api/v1/reservations/", headers=c_headers, json={"book_id": PHYSICAL_BOOK_ID, "user_id": c_id})
        assert res_a.status_code == res_b.status_code == res_c.status_code == 201

        queue = client.get(f"/api/v1/reservations/queue/{PHYSICAL_BOOK_ID}", headers=librarian_headers).json()
        ordered_ids = [r["user_id"] for r in queue if r["user_id"] in (a_id, b_id, c_id)]
        assert ordered_ids == [a_id, b_id, c_id]

        client.put(f"/api/v1/borrow/return/{borrow_id}", headers=librarian_headers)
        borrow_id = None

        mine_a = client.get("/api/v1/reservations/me", headers=a_headers).json()
        assert next(r for r in mine_a if r["id"] == res_a.json()["id"])["status"] == "approved"

        mine_b = client.get("/api/v1/reservations/me", headers=b_headers).json()
        assert next(r for r in mine_b if r["id"] == res_b.json()["id"])["status"] == "waiting"

        mine_c = client.get("/api/v1/reservations/me", headers=c_headers).json()
        assert next(r for r in mine_c if r["id"] == res_c.json()["id"])["status"] == "waiting"

        # A gets the copy; B is not allowed to jump the queue.
        b_attempt = client.post(
            "/api/v1/borrow/request", headers=b_headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
        )
        assert b_attempt.status_code == 400

        a_claim = client.post(
            "/api/v1/borrow/request", headers=a_headers, json={"book_id": PHYSICAL_BOOK_ID, "borrow_type": "physical"}
        )
        assert a_claim.status_code == 201
        borrow_id = a_claim.json()["id"]
    finally:
        if borrow_id:
            db = SessionLocal()
            db.query(Borrow).filter(Borrow.id == borrow_id).delete()
            db.commit()
            db.close()
        for uid in (holder_id, a_id, b_id, c_id):
            _cleanup_qa_user(uid)
        _restore_copies(PHYSICAL_BOOK_ID, original_available)


def test_ebook_cannot_be_reserved(member_headers):
    resp = client.post(
        "/api/v1/reservations/", headers=member_headers, json={"book_id": EBOOK_BOOK_ID, "user_id": 2}
    )
    assert resp.status_code == 400
    assert "e-book" in resp.json()["detail"].lower()


def test_manual_reservation_approve_endpoint_does_not_exist(librarian_headers):
    resp = client.put("/api/v1/reservations/approve/999999", headers=librarian_headers)
    assert resp.status_code == 404


# ---------------------------------------------------------------------
# Membership card ID lookup (staff-assisted "Issue Books" flow)
# ---------------------------------------------------------------------

def test_librarian_can_look_up_member_by_membership_id(librarian_headers):
    user_id, membership_id, _ = _register_and_login("cardlookup")

    try:
        resp = client.get(f"/api/v1/users/by-membership/{membership_id}", headers=librarian_headers)
        assert resp.status_code == 200
        assert resp.json()["id"] == user_id
    finally:
        _cleanup_qa_user(user_id)


def test_member_cannot_look_up_another_member_by_membership_id(member_headers):
    resp = client.get("/api/v1/users/by-membership/M0002", headers=member_headers)
    assert resp.status_code == 403


def test_membership_id_lookup_404_for_unknown_id(librarian_headers):
    resp = client.get("/api/v1/users/by-membership/M9999", headers=librarian_headers)
    assert resp.status_code == 404


# ---------------------------------------------------------------------
# Librarian creation permission matrix (re-verified alongside this pass)
# ---------------------------------------------------------------------

def test_only_admin_can_promote_a_user_to_librarian(admin_headers, librarian_headers, member_headers):
    user_id, _, _ = _register_and_login("promotecheck")

    try:
        assert client.put(f"/api/v1/users/{user_id}", headers=member_headers, json={"role": "librarian"}).status_code == 403
        assert client.put(f"/api/v1/users/{user_id}", headers=librarian_headers, json={"role": "librarian"}).status_code == 403

        as_admin = client.put(f"/api/v1/users/{user_id}", headers=admin_headers, json={"role": "librarian"})
        assert as_admin.status_code == 200
        assert as_admin.json()["role"] == "librarian"
    finally:
        _cleanup_qa_user(user_id)
