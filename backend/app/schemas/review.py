from datetime import datetime
from pydantic import BaseModel, Field


class ReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = None


class ReviewUser(BaseModel):
    id: int
    full_name: str

    class Config:
        from_attributes = True


class ReviewResponse(BaseModel):
    id: int
    book_id: int
    rating: int
    comment: str | None = None
    created_at: datetime
    user: ReviewUser

    class Config:
        from_attributes = True


class ReviewSummary(BaseModel):
    average_rating: float
    review_count: int
