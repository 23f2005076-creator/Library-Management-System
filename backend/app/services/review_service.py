from sqlalchemy.orm import Session
from sqlalchemy.orm import joinedload
from sqlalchemy import func

from app.models.book import Book
from app.models.borrow import Borrow
from app.models.review import Review
from app.models.user import User
from app.models.enums import UserRole
from app.schemas.review import ReviewCreate


def get_book_reviews(db: Session, book_id: int):

    return (
        db.query(Review)
        .options(joinedload(Review.user))
        .filter(Review.book_id == book_id)
        .order_by(Review.created_at.desc())
        .all()
    )


def get_review_summary(db: Session, book_id: int):

    average_rating, review_count = (
        db.query(
            func.coalesce(func.avg(Review.rating), 0.0),
            func.count(Review.id)
        )
        .filter(Review.book_id == book_id)
        .first()
    )

    return {
        "average_rating": round(float(average_rating), 2),
        "review_count": review_count
    }


def create_review(
    db: Session,
    book_id: int,
    user_id: int,
    data: ReviewCreate
):

    book = db.query(Book).filter(Book.id == book_id).first()

    if not book:
        raise ValueError("Book not found")

    has_borrowed = (
        db.query(Borrow)
        .filter(
            Borrow.book_id == book_id,
            Borrow.user_id == user_id
        )
        .first()
    )

    if not has_borrowed:
        raise ValueError(
            "You can only review books you have borrowed."
        )

    existing_review = (
        db.query(Review)
        .filter(
            Review.book_id == book_id,
            Review.user_id == user_id
        )
        .first()
    )

    if existing_review:
        existing_review.rating = data.rating
        existing_review.comment = data.comment

        db.commit()
        db.refresh(existing_review)

        return existing_review

    review = Review(
        book_id=book_id,
        user_id=user_id,
        rating=data.rating,
        comment=data.comment
    )

    db.add(review)
    db.commit()
    db.refresh(review)

    return review


def delete_review(
    db: Session,
    review_id: int,
    current_user: User
):

    review = db.query(Review).filter(Review.id == review_id).first()

    if not review:
        raise ValueError("Review not found")

    is_owner = review.user_id == current_user.id
    is_moderator = current_user.role in (
        UserRole.LIBRARIAN,
        UserRole.ADMIN
    )

    if not is_owner and not is_moderator:
        raise ValueError("You are not allowed to delete this review")

    db.delete(review)
    db.commit()
