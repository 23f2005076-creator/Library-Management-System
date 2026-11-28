"""Central location for business rules that must not be duplicated
across the frontend or scattered across backend modules.
"""


def is_book_free(is_premium: bool) -> bool:
    """Whether a book is freely/publicly accessible.

    A librarian/admin sets is_premium manually per book; this function is
    the single place that turns that flag into an access decision, so the
    books API filter, the BookResponse schema, and the reading-access
    checks all agree on what "free" means.
    """
    return not is_premium
