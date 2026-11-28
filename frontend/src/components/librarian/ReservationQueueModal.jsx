import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Clock } from "lucide-react";
import { toast } from "react-toastify";

import { getReservationQueue } from "../../services/librarianReservationService";

// Informational/operational visibility only - there is deliberately no
// "approve" action here. Fulfillment is fully automatic (see backend
// process_next_reservation); a librarian can only watch the queue.
export default function ReservationQueueModal({ bookTitle, bookId, onClose }) {
  const [queue, setQueue] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getReservationQueue(bookId)
      .then(setQueue)
      .catch(() => toast.error("Unable to load the reservation queue."))
      .finally(() => setLoading(false));
  }, [bookId]);

  return createPortal(
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md max-h-[80vh] flex flex-col">

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-lg font-bold text-slate-900 truncate pr-4">
            Reservation Queue for "{bookTitle}"
          </h2>

          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 text-slate-400 hover:text-slate-700 transition"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div key={i} className="h-14 rounded-xl bg-slate-100 animate-pulse" />
              ))}
            </div>
          ) : queue.length === 0 ? (
            <p className="text-center text-sm text-slate-400 py-8">
              No one is currently waiting for this book.
            </p>
          ) : (
            <ol className="space-y-2">
              {queue.map((r, index) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-slate-100"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="shrink-0 w-6 h-6 rounded-full bg-slate-100 text-slate-600 text-xs font-bold flex items-center justify-center">
                      {index + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 truncate">
                        {r.user.full_name}
                        <span className="text-slate-400 font-normal"> — {r.user.membership_id}</span>
                      </p>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock size={12} />
                        Reserved {new Date(r.reservation_date).toLocaleString(undefined, {
                          month: "short", day: "numeric", hour: "numeric", minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>

                  {r.status === "approved" && (
                    <span className="shrink-0 text-xs font-semibold text-emerald-600">
                      Ready to collect
                    </span>
                  )}
                </li>
              ))}
            </ol>
          )}
        </div>

      </div>
    </div>,
    document.body
  );
}
