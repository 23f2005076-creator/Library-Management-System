import { useState } from "react";
import { Link } from "react-router-dom";
import { BookOpen, CheckCircle2, Lock } from "lucide-react";

import Badge from "../ui/Badge";

function borrowStatusColor(status) {
  switch (status) {
    case "borrowed":
      return "green";
    case "approved":
      return "blue";
    case "overdue":
      return "red";
    case "lost":
    case "damaged":
      return "red";
    default:
      return "gray";
  }
}

function borrowStatusLabel(status) {
  if (status === "approved") return "Approved — Collect at Library";
  return status;
}

function readButtonLabel(progress) {
  if (!progress || progress.status === "not_started") {
    return "Read Book";
  }

  if (progress.status === "completed") {
    return "Read Again";
  }

  return "Continue Reading";
}

function MyBookCard({ item }) {
  const [imgFailed, setImgFailed] = useState(false);
  const { book, borrow_status, borrow_date, due_date, can_read_ebook, reading_progress } = item;
  const hasCover = book.cover_image && !imgFailed;

  return (
    <div
      className="
        bg-white rounded-3xl shadow-sm border border-slate-200
        overflow-hidden hover:shadow-lg transition-all duration-300
        flex flex-col
      "
    >
      <div className="relative h-56 overflow-hidden bg-gradient-to-br from-indigo-600 via-violet-600 to-cyan-600">
        {hasCover ? (
          <img
            src={book.cover_image}
            alt={book.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <BookOpen size={56} className="text-white/90" />
          </div>
        )}

        <div className="absolute top-3 left-3 flex flex-wrap gap-2">
          {book.is_public && <Badge color="green">Free</Badge>}
          <Badge color={book.is_ebook ? "blue" : "gray"}>
            {book.is_ebook ? "E-book Available" : "Physical Only"}
          </Badge>
        </div>
      </div>

      <div className="p-5 flex flex-col flex-1">
        <h3 className="font-display text-lg font-bold text-slate-900 line-clamp-1">
          {book.title}
        </h3>

        <p className="text-slate-500 text-sm mt-1">
          {book.author || "Unknown author"}
        </p>

        {borrow_status && (
          <div className="flex items-center gap-2 mt-3">
            <Badge color={borrowStatusColor(borrow_status)}>
              {borrowStatusLabel(borrow_status)}
            </Badge>

            {borrow_date && (
              <span className="text-xs text-slate-400">
                Borrowed {new Date(borrow_date).toLocaleDateString()}
              </span>
            )}
          </div>
        )}

        {due_date && (borrow_status === "borrowed" || borrow_status === "overdue") && (
          <p className="text-xs text-slate-500 mt-1">
            Due {new Date(due_date).toLocaleDateString()}
          </p>
        )}

        {book.is_ebook && reading_progress && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-slate-500 mb-1">
              <span>
                Page {reading_progress.current_page} of {reading_progress.total_pages}
              </span>
              <span>{reading_progress.progress_percentage}%</span>
            </div>

            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-600 transition-all"
                style={{ width: `${reading_progress.progress_percentage}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto pt-5 space-y-3">
          {book.is_ebook && (
            can_read_ebook ? (
              <Link
                to={`/member/reader/${book.id}`}
                className="
                  w-full inline-flex items-center justify-center gap-2
                  rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600
                  text-white font-semibold py-3
                  hover:opacity-95 transition
                "
              >
                {reading_progress?.status === "completed" ? (
                  <CheckCircle2 size={18} />
                ) : (
                  <BookOpen size={18} />
                )}
                {readButtonLabel(reading_progress)}
              </Link>
            ) : (
              <div
                className="
                  w-full inline-flex items-center justify-center gap-2
                  rounded-xl bg-slate-100 text-slate-400 font-medium py-3
                  cursor-not-allowed
                "
                title="Your access to this e-book has ended"
              >
                <Lock size={16} />
                Access Ended
              </div>
            )
          )}

          <Link
            to={`/member/book-details/${book.id}`}
            className="
              w-full inline-flex items-center justify-center gap-2
              rounded-xl border border-slate-300 font-medium py-3
              hover:bg-slate-100 transition
            "
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}

export default MyBookCard;
