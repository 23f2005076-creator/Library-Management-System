import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { requestBorrow } from "../../services/borrowService";
import { reserveBook } from "../../services/reservationService";
import { useAuth } from "../../hooks/useAuth";
import DashboardLayout from "../../layouts/DashboardLayout";

import DashboardHeader from "../../components/dashboard/DashboardHeader";

import BookDetailsCard from "../../components/books/BookDetailsCard";
import BookReviews from "../../components/books/BookReviews";
import BorrowTypeModal from "../../components/books/BorrowTypeModal";

import FullScreenLoader from "../../components/ui/FullScreenLoader";

import { getBookById } from "../../services/bookService";

import { toast } from "react-toastify";

function BookDetails() {

  const { id } = useParams();
  const navigate = useNavigate();

  const [book, setBook] = useState(null);

  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [showBorrowTypeModal, setShowBorrowTypeModal] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);

  useEffect(() => {

    async function loadBook() {

      try {

        const data = await getBookById(id);

        setBook(data);

      }

      catch {

        toast.error("Unable to load book.");

      }

      finally {

        setLoading(false);

      }

    }

    loadBook();

  }, [id]);

  if (loading) {

    return <FullScreenLoader />;

  }

  if (!book) {

    return (

      <DashboardLayout>

        <div className="text-center py-24">

          <h2 className="text-3xl font-bold">

            Book not found

          </h2>

        </div>

      </DashboardLayout>

    );

  }

  const handleBorrow = () => {
    setShowBorrowTypeModal(true);
  };

  const handleChooseBorrowType = async (borrowType) => {

    setSubmittingRequest(true);

    try {

      await requestBorrow(book.id, borrowType);

      toast.success(
        "Borrow request submitted. You'll be notified once the library approves it."
      );

      setShowBorrowTypeModal(false);

      const updatedBook =
        await getBookById(book.id);

      setBook(updatedBook);

    }

    catch (error) {

      toast.error(

        error.response?.data?.detail ||

        "Unable to submit borrow request."

      );

    }

    finally {

      setSubmittingRequest(false);

    }

  };

  const handleReserve = async () => {

    try {

      await reserveBook({

        user_id: user.id,

        book_id: book.id,

      });

      toast.success(
        "Book reserved successfully!"
      );

    }

    catch (error) {

      toast.error(

        error.response?.data?.detail ||

        "Unable to reserve book."

      );

    }

  };

  return (

    <DashboardLayout>

      <DashboardHeader

        title="Book Details"

        subtitle="View complete information about this book."

      />

      <button
        onClick={() => navigate(-1)}
        className="
          inline-flex items-center gap-2 mt-4
          text-slate-600 font-medium hover:text-indigo-600 transition
        "
      >
        <ArrowLeft size={18} />
        Back
      </button>

      <div className="mt-8">

        <BookDetailsCard

          book={book}

          onBorrow={handleBorrow}

          onReserve={handleReserve}

        />

        <BookReviews bookId={book.id} />

      </div>

      {showBorrowTypeModal && (
        <BorrowTypeModal
          book={book}
          submitting={submittingRequest}
          onChoose={handleChooseBorrowType}
          onClose={() => setShowBorrowTypeModal(false)}
        />
      )}

    </DashboardLayout>

  );

}

export default BookDetails;