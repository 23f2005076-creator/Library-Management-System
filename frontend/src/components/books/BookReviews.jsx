import { useEffect, useState } from "react";
import { Star, MessageSquare, Trash2 } from "lucide-react";
import { toast } from "react-toastify";

import {
  getBookReviews,
  getBookReviewSummary,
  submitReview,
  deleteReview,
} from "../../services/reviewService";
import { useAuth } from "../../hooks/useAuth";

function StarPicker({ value, onChange }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className="p-0.5"
        >
          <Star
            size={24}
            className={
              n <= value
                ? "fill-amber-400 text-amber-400"
                : "text-slate-300"
            }
          />
        </button>
      ))}
    </div>
  );
}

function StarRow({ rating }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={16}
          className={
            n <= rating
              ? "fill-amber-400 text-amber-400"
              : "text-slate-300"
          }
        />
      ))}
    </div>
  );
}

function BookReviews({ bookId }) {

  const { user } = useAuth();

  const canModerate = user?.role?.toUpperCase() === "LIBRARIAN" || user?.role?.toUpperCase() === "ADMIN";

  const [reviews, setReviews] = useState([]);

  const [summary, setSummary] = useState({ average_rating: 0, review_count: 0 });

  const [rating, setRating] = useState(0);

  const [comment, setComment] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const loadReviews = async () => {

    try {

      const [reviewsData, summaryData] = await Promise.all([
        getBookReviews(bookId),
        getBookReviewSummary(bookId),
      ]);

      setReviews(reviewsData);

      setSummary(summaryData);

    }

    catch (error) {

      console.error(error);

    }

  };

  useEffect(() => {

    loadReviews();

  }, [bookId]);

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (!rating) {

      toast.error("Please select a rating.");

      return;

    }

    try {

      setSubmitting(true);

      await submitReview(bookId, { rating, comment: comment || null });

      toast.success("Review submitted.");

      setRating(0);

      setComment("");

      loadReviews();

    }

    catch (error) {

      toast.error(
        error.response?.data?.detail ||
        "Unable to submit review."
      );

    }

    finally {

      setSubmitting(false);

    }

  };

  const handleDelete = async (reviewId) => {

    try {

      await deleteReview(bookId, reviewId);

      toast.success("Review deleted.");

      loadReviews();

    }

    catch (error) {

      toast.error(
        error.response?.data?.detail ||
        "Unable to delete review."
      );

    }

  };

  return (

    <div className="mt-12">

      <div className="flex items-center gap-4">

        <h3 className="font-display font-bold text-2xl text-slate-900">
          Reviews
        </h3>

        {summary.review_count > 0 && (
          <div className="flex items-center gap-2 text-slate-600">
            <StarRow rating={Math.round(summary.average_rating)} />
            <span className="text-sm">
              {summary.average_rating.toFixed(1)} ({summary.review_count})
            </span>
          </div>
        )}

      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 rounded-2xl border border-slate-200 p-6 space-y-4"
      >

        <div>
          <p className="font-medium text-slate-700 mb-2">Your rating</p>
          <StarPicker value={rating} onChange={setRating} />
        </div>

        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Share your thoughts on this book (optional)"
          rows={3}
          className="w-full rounded-xl border border-slate-300 p-3 text-sm"
        />

        <button
          type="submit"
          disabled={submitting}
          className="
            px-6 py-3 rounded-xl bg-slate-900 text-white font-semibold
            hover:bg-slate-700 transition disabled:opacity-50
          "
        >
          Submit Review
        </button>

        <p className="text-xs text-slate-400">
          You can only review books you've borrowed.
        </p>

      </form>

      <div className="mt-8 space-y-6">

        {reviews.length === 0 ? (

          <div className="flex flex-col items-center py-10 text-slate-400">
            <MessageSquare size={28} strokeWidth={1.5} />
            <p className="mt-2 text-sm">No reviews yet.</p>
          </div>

        ) : (

          reviews.map((review) => (

            <div key={review.id} className="border-b border-slate-100 pb-6">

              <div className="flex items-center justify-between">
                <span className="font-medium text-slate-800">
                  {review.user.full_name}
                </span>
                <div className="flex items-center gap-3">
                  <StarRow rating={review.rating} />
                  {(review.user.id === user?.id || canModerate) && (
                    <button
                      type="button"
                      onClick={() => handleDelete(review.id)}
                      className="text-slate-400 hover:text-red-500 transition"
                      aria-label="Delete review"
                    >
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </div>

              {review.comment && (
                <p className="mt-2 text-slate-600 text-sm leading-6">
                  {review.comment}
                </p>
              )}

            </div>

          ))

        )}

      </div>

    </div>

  );

}

export default BookReviews;
