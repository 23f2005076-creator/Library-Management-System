import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { LogIn, ArrowLeft } from "lucide-react";
import { toast } from "react-toastify";

import MainLayout from "../../layouts/MainLayout";
import BookDetailsCard from "../../components/books/BookDetailsCard";
import BookReviews from "../../components/books/BookReviews";
import FullScreenLoader from "../../components/ui/FullScreenLoader";

import { getBookById } from "../../services/bookService";
import { borrowBook } from "../../services/borrowService";
import { reserveBook } from "../../services/reservationService";
import { useAuth } from "../../hooks/useAuth";

function PublicBookDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadBook() {
      setLoading(true);
      setError(false);

      try {
        const data = await getBookById(id);

        if (!cancelled) {
          setBook(data);
        }
      } catch {
        if (!cancelled) {
          setError(true);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadBook();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const requireLogin = () => {
    navigate(`/login?redirect=${encodeURIComponent(`/books/${id}`)}`);
  };

  const handleBorrow = async () => {
    if (!isAuthenticated) {
      requireLogin();
      return;
    }

    try {
      await borrowBook({ user_id: user.id, book_id: book.id });
      toast.success("Book borrowed successfully!");
      const updated = await getBookById(book.id);
      setBook(updated);
    } catch (err) {
      toast.error(
        err.response?.data?.detail || "Unable to borrow book."
      );
    }
  };

  const handleReserve = async () => {
    if (!isAuthenticated) {
      requireLogin();
      return;
    }

    try {
      await reserveBook({ user_id: user.id, book_id: book.id });
      toast.success("Book reserved successfully!");
    } catch (err) {
      toast.error(
        err.response?.data?.detail || "Unable to reserve book."
      );
    }
  };

  if (loading) {
    return <FullScreenLoader />;
  }

  if (error || !book) {
    return (
      <MainLayout>
        <div className="text-center py-24">
          <h2 className="text-3xl font-bold">Book not found</h2>
          <p className="text-slate-500 mt-2">
            This book may have been removed or the link is incorrect.
          </p>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto px-6 py-10">
        <button
          onClick={() => navigate(-1)}
          className="
            inline-flex items-center gap-2 mb-6
            text-slate-600 font-medium hover:text-indigo-600 transition
          "
        >
          <ArrowLeft size={18} />
          Back
        </button>

        {book.is_public && (
          <div className="mb-8 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-6 py-4 font-medium">
            This book is freely accessible to everyone.
          </div>
        )}

        <BookDetailsCard
          book={book}
          onBorrow={handleBorrow}
          onReserve={handleReserve}
          isAuthenticated={isAuthenticated}
        />

        {!isAuthenticated && (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-slate-50 p-8 text-center">
            <LogIn size={32} className="mx-auto text-indigo-600" />

            <h3 className="mt-4 text-xl font-bold text-slate-900">
              Login required to borrow or reserve
            </h3>

            <p className="mt-2 text-slate-500">
              Sign in to borrow this book, reserve it, or track your
              reading progress.
            </p>

            <div className="mt-6 flex justify-center gap-4">
              <button
                onClick={requireLogin}
                className="
                  px-8 py-3 rounded-2xl
                  bg-gradient-to-r from-indigo-600 to-violet-600
                  text-white font-semibold shadow-lg
                  hover:opacity-95 transition
                "
              >
                Login to Continue
              </button>

              <Link
                to="/register"
                className="
                  px-8 py-3 rounded-2xl border border-slate-300
                  font-medium hover:bg-slate-100 transition
                "
              >
                Create Account
              </Link>
            </div>
          </div>
        )}

        <BookReviews bookId={book.id} />
      </div>
    </MainLayout>
  );
}

export default PublicBookDetails;
