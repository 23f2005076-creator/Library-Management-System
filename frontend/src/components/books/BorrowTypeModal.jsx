import { createPortal } from "react-dom";
import { BookOpen, Tablet, X } from "lucide-react";

// "A Member NEVER gets a book immediately after clicking Borrow" - this
// is the first step for every physical/e-book borrow: the member picks
// a mode, then submits a request (see borrowService.requestBorrow).
// Both physical and e-book require librarian approval before anything
// is granted.
export default function BorrowTypeModal({ book, onChoose, onClose, submitting }) {
  return createPortal(
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6 relative">

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition"
        >
          <X size={20} />
        </button>

        <h2 className="text-xl font-bold text-slate-900 pr-8">
          How would you like to borrow this book?
        </h2>

        <p className="text-sm text-slate-500 mt-1 truncate">
          {book.title}
        </p>

        <div className="mt-6 space-y-3">
          <button
            type="button"
            disabled={submitting}
            onClick={() => onChoose("physical")}
            className="
              w-full flex items-center gap-4 p-4 rounded-2xl border border-slate-200
              hover:border-indigo-400 hover:bg-indigo-50/50 transition text-left
              disabled:opacity-50 disabled:cursor-not-allowed
            "
          >
            <div className="w-11 h-11 shrink-0 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <BookOpen size={20} />
            </div>
            <div>
              <p className="font-semibold text-slate-900">Physical Book</p>
              <p className="text-sm text-slate-500">
                Collect it from the library once approved.
              </p>
            </div>
          </button>

          {book.is_ebook && (
            <button
              type="button"
              disabled={submitting}
              onClick={() => onChoose("ebook")}
              className="
                w-full flex items-center gap-4 p-4 rounded-2xl border border-slate-200
                hover:border-indigo-400 hover:bg-indigo-50/50 transition text-left
                disabled:opacity-50 disabled:cursor-not-allowed
              "
            >
              <div className="w-11 h-11 shrink-0 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Tablet size={20} />
              </div>
              <div>
                <p className="font-semibold text-slate-900">E-book</p>
                <p className="text-sm text-slate-500">
                  Read in-app once approved - no trip to the library.
                </p>
              </div>
            </button>
          )}
        </div>

        <p className="mt-5 text-xs text-slate-400">
          Either way, a librarian needs to approve your request first.
        </p>

      </div>
    </div>,
    document.body
  );
}
