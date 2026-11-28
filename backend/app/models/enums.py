import enum


class UserRole(str, enum.Enum):
    MEMBER = "member"
    LIBRARIAN = "librarian"
    ADMIN = "admin"


class BorrowType(str, enum.Enum):
    """What a Borrow row actually grants - a book can offer both (see
    Book.is_ebook, which only means "an e-book edition exists", not
    "physical copies don't"), so the member picks one per request.
    """
    PHYSICAL = "physical"
    EBOOK = "ebook"


class BorrowStatus(str, enum.Enum):
    """State machine (see app.services.borrow_service):

    PENDING_APPROVAL -> APPROVED -> BORROWED -> RETURNED
                      \\-> REJECTED   \\-> CANCELLED
                                       (LOST/DAMAGED instead of RETURNED,
                                        physical only, from BORROWED)

    Every member-submitted request (physical or e-book) starts at
    PENDING_APPROVAL - nothing is granted until a librarian approves it.
    Physical: approval -> APPROVED ("awaiting collection": due date set,
    the copy is already decremented, but the member doesn't have it in
    hand yet) -> a librarian confirms collection -> BORROWED.
    E-book: approval grants access immediately, so it goes straight to
    BORROWED (there's nothing to "collect").
    A staff-issued walk-in checkout (Librarian/Admin issuing directly,
    physical or e-book) also goes straight to BORROWED - see
    borrow_service.borrow_book - since the staff member handing over
    the book *is* the collection/approval step in person.
    """
    PENDING_APPROVAL = "pending_approval"
    # Physical only: approved, due date + copy already committed, but
    # not yet physically handed to the member.
    APPROVED = "approved"
    # Terminal: the librarian declined a PENDING_APPROVAL request.
    REJECTED = "rejected"
    # Terminal: an APPROVED (awaiting collection) request that the
    # member never came to collect - the librarian cancelled it and the
    # copy went back into circulation.
    CANCELLED = "cancelled"
    BORROWED = "borrowed"
    RETURNED = "returned"
    OVERDUE = "overdue"
    LOST = "lost"
    DAMAGED = "damaged"

class ReservationStatus(str, enum.Enum):
    WAITING = "waiting"
    APPROVED = "approved"
    CANCELLED = "cancelled"
    REJECTED = "rejected"

class BookRequestStatus(str, enum.Enum):
    PENDING = "pending"
    FULFILLED = "fulfilled"
    REJECTED = "rejected"

class ContactCategory(str, enum.Enum):
    BUG_REPORT = "bug_report"
    BOOK_ISSUE = "book_issue"
    BORROWING_ISSUE = "borrowing_issue"
    RESERVATION_ISSUE = "reservation_issue"
    EBOOK_ISSUE = "ebook_issue"
    ACCOUNT_ISSUE = "account_issue"
    FINE_ISSUE = "fine_issue"
    OTHER = "other"

