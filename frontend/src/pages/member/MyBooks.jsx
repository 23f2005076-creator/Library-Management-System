import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BookX, Search } from "lucide-react";
import { toast } from "react-toastify";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import FullScreenLoader from "../../components/ui/FullScreenLoader";
import MyBookCard from "../../components/books/MyBookCard";

import { getMyBooks } from "../../services/readingService";

function MyBooks() {
  const [books, setBooks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadMyBooks();
  }, []);

  async function loadMyBooks() {
    setLoading(true);
    setError(false);

    try {
      const data = await getMyBooks();
      setBooks(data);
    } catch {
      setError(true);
      toast.error("Unable to load your books.");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <FullScreenLoader />;
  }

  return (
    <DashboardLayout>
      <PageHeader
        title="My Books"
        subtitle="Everything you've borrowed or read, in one place."
      />

      {error && (
        <div className="text-center py-16">
          <p className="text-slate-500">
            Something went wrong loading your books.
          </p>
          <button
            onClick={loadMyBooks}
            className="mt-4 px-6 py-2 rounded-xl bg-slate-900 text-white font-medium hover:bg-slate-800 transition"
          >
            Try Again
          </button>
        </div>
      )}

      {!error && books.length === 0 && (
        <div className="text-center py-24">
          <BookX size={80} className="mx-auto text-slate-300" />

          <h2 className="text-2xl font-bold mt-6 text-slate-900">
            You haven't borrowed any books yet.
          </h2>

          <p className="text-slate-500 mt-2">
            Explore the catalogue and borrow your first book.
          </p>

          <Link
            to="/member/search-books"
            className="
              mt-6 inline-flex items-center gap-2
              px-8 py-3 rounded-2xl
              bg-gradient-to-r from-indigo-600 to-violet-600
              text-white font-semibold shadow-lg
              hover:opacity-95 transition
            "
          >
            <Search size={18} />
            Browse Books
          </Link>
        </div>
      )}

      {!error && books.length > 0 && (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-6">
          {books.map((item) => (
            <MyBookCard key={item.book.id} item={item} />
          ))}
        </div>
      )}
    </DashboardLayout>
  );
}

export default MyBooks;
