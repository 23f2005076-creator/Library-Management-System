import { useState } from "react";
import { Search, UserCheck, BookOpen, Tablet, IdCard } from "lucide-react";
import { toast } from "react-toastify";

import Card from "../ui/Card";
import Button from "../ui/Button";
import Badge from "../ui/Badge";

import { getMemberByMembershipId, issueBook } from "../../services/librarianBorrowService";
import { getBooks, getBookById } from "../../services/bookService";

// Shared by the "Issue Books" page (book search included) and the
// "Manage Books" per-book Issue Book modal (book pre-selected, search
// skipped) - both call the exact same issueBook() service, so issuing
// behaves identically everywhere (see backend/app/services/
// borrow_service.borrow_book, the one function both paths hit).
export default function IssueBookForm({ preselectedBook = null, onIssued }) {
  const [membershipId, setMembershipId] = useState("");
  const [member, setMember] = useState(null);
  const [memberLoading, setMemberLoading] = useState(false);

  const [bookQuery, setBookQuery] = useState("");
  const [bookResults, setBookResults] = useState([]);
  const [bookSearching, setBookSearching] = useState(false);
  const [selectedBook, setSelectedBook] = useState(preselectedBook);

  const [borrowType, setBorrowType] = useState("physical");
  const [issuing, setIssuing] = useState(false);

  const handleFindMember = async (e) => {
    e?.preventDefault();

    if (!membershipId.trim()) {
      toast.error("Enter a membership ID.");
      return;
    }

    setMemberLoading(true);
    setMember(null);

    try {
      const found = await getMemberByMembershipId(membershipId.trim());
      setMember(found);
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
        "No member found with that membership ID."
      );
    } finally {
      setMemberLoading(false);
    }
  };

  const handleFindBook = async (e) => {
    e?.preventDefault();

    const query = bookQuery.trim();

    if (!query) {
      toast.error("Enter a book title or ID.");
      return;
    }

    setBookSearching(true);
    setBookResults([]);

    try {
      if (/^\d+$/.test(query)) {
        const book = await getBookById(query);
        setBookResults([book]);
      } else {
        const result = await getBooks({ search: query, page_size: 8 });
        setBookResults(result.items || []);

        if ((result.items || []).length === 0) {
          toast.error("No books matched that search.");
        }
      }
    } catch {
      toast.error("No book found for that search.");
    } finally {
      setBookSearching(false);
    }
  };

  const chooseBook = (book) => {
    setSelectedBook(book);
    setBookResults([]);
    setBorrowType("physical");
  };

  const handleIssue = async () => {
    if (!member) {
      toast.error("Find a member first.");
      return;
    }

    if (!selectedBook) {
      toast.error("Select a book first.");
      return;
    }

    setIssuing(true);

    try {
      await issueBook({
        user_id: member.id,
        book_id: selectedBook.id,
        borrow_type: borrowType,
      });

      toast.success(`Issued "${selectedBook.title}" to ${member.full_name}.`);

      setMembershipId("");
      setMember(null);

      if (!preselectedBook) {
        setBookQuery("");
        setSelectedBook(null);
      }

      onIssued?.();
    } catch (error) {
      toast.error(
        error.response?.data?.detail ||
        "Unable to issue this book."
      );
    } finally {
      setIssuing(false);
    }
  };

  return (
    <Card hover={false}>
      <h3 className="text-lg font-bold text-slate-900">Issue Book Directly</h3>
      <p className="text-sm text-slate-500 mt-1">
        For a member who has their library card but hasn't submitted an online request.
      </p>

      <form onSubmit={handleFindMember} className="mt-5 flex gap-3">
        <div className="relative flex-1">
          <IdCard size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={membershipId}
            onChange={(e) => setMembershipId(e.target.value)}
            placeholder="Member Membership ID (e.g. M0002)"
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
          />
        </div>
        <Button type="submit" variant="outline" loading={memberLoading}>
          <Search size={16} />
          Find
        </Button>
      </form>

      {member && (
        <div className="mt-3 flex items-center gap-3 rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3">
          <UserCheck size={18} className="text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 truncate">{member.full_name}</p>
            <p className="text-xs text-slate-500 truncate">
              {member.membership_id} · {member.email}
              {!member.is_active && (
                <span className="ml-2 font-semibold text-red-600">Deactivated</span>
              )}
            </p>
          </div>
        </div>
      )}

      {!preselectedBook && (
        <>
          <form onSubmit={handleFindBook} className="mt-5 flex gap-3">
            <div className="relative flex-1">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={bookQuery}
                onChange={(e) => setBookQuery(e.target.value)}
                placeholder="Book title or ID"
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 text-sm focus:outline-none focus:border-indigo-500"
              />
            </div>
            <Button type="submit" variant="outline" loading={bookSearching}>
              <Search size={16} />
              Search
            </Button>
          </form>

          {bookResults.length > 0 && (
            <div className="mt-3 space-y-2 max-h-56 overflow-y-auto">
              {bookResults.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  onClick={() => chooseBook(book)}
                  className="w-full text-left flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border border-slate-100 hover:border-indigo-300 hover:bg-indigo-50/50 transition"
                >
                  <span className="truncate">
                    <span className="font-medium text-slate-800">{book.title}</span>
                    <span className="text-slate-400"> · #{book.id}</span>
                  </span>
                  <span className="shrink-0 text-xs text-slate-500">
                    {book.available_copies} available
                  </span>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {selectedBook && (
        <div className="mt-3 rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-semibold text-slate-900 truncate">{selectedBook.title}</p>
              <p className="text-xs text-slate-500">
                #{selectedBook.id} · {selectedBook.available_copies} physical copies available
              </p>
            </div>

            {!selectedBook.is_active && <Badge color="red">Archived</Badge>}
          </div>

          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-700 mb-2">Borrow as:</p>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setBorrowType("physical")}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition ${
                  borrowType === "physical"
                    ? "border-indigo-500 bg-indigo-100 text-indigo-700"
                    : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                }`}
              >
                <BookOpen size={16} />
                Physical Book
              </button>

              {selectedBook.is_ebook && (
                <button
                  type="button"
                  onClick={() => setBorrowType("ebook")}
                  className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-sm font-medium transition ${
                    borrowType === "ebook"
                      ? "border-indigo-500 bg-indigo-100 text-indigo-700"
                      : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                  }`}
                >
                  <Tablet size={16} />
                  E-book
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="mt-5 flex justify-end">
        <Button onClick={handleIssue} loading={issuing} disabled={!member || !selectedBook}>
          Issue Book
        </Button>
      </div>
    </Card>
  );
}
