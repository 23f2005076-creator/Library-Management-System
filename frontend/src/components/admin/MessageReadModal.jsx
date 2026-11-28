import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import Button from "../ui/Button";
import Badge from "../ui/Badge";

import { getContactMessage, categoryLabel } from "../../services/contactService";

// Fetching the message (getContactMessage) marks it read server-side
// (see backend/app/services/contact_service.py:get_message_for_admin) -
// onClose is called once on unmount either way, so the parent always
// re-fetches the list/unread-count after this closes.
export default function MessageReadModal({ messageId, onClose }) {
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;

    getContactMessage(messageId)
      .then((data) => {
        if (!cancelled) setMessage(data);
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [messageId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose();
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg max-h-[85vh] flex flex-col">

        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
          <h2 className="text-lg font-bold text-slate-900 truncate pr-4">
            {loading ? "Loading..." : message?.subject || "Message"}
          </h2>

          <button
            onClick={onClose}
            aria-label="Close"
            className="shrink-0 text-slate-400 hover:text-slate-700 transition"
          >
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <div className="space-y-3">
              <div className="h-4 w-1/2 rounded bg-slate-100 animate-pulse" />
              <div className="h-4 w-1/3 rounded bg-slate-100 animate-pulse" />
              <div className="h-24 rounded bg-slate-100 animate-pulse mt-4" />
            </div>
          ) : error ? (
            <p className="text-center text-sm text-slate-500 py-6">
              Unable to load this message.
            </p>
          ) : (
            <>
              <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-2 text-sm">
                <dt className="text-slate-500">From:</dt>
                <dd className="text-slate-800 font-medium">{message.sender.full_name}</dd>

                <dt className="text-slate-500">Email:</dt>
                <dd className="text-slate-800">{message.sender.email}</dd>

                <dt className="text-slate-500">Category:</dt>
                <dd className="text-slate-800">{categoryLabel(message.category)}</dd>

                <dt className="text-slate-500">Received:</dt>
                <dd className="text-slate-800">
                  {new Date(message.created_at).toLocaleString(undefined, {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </dd>
              </dl>

              <hr className="my-4 border-slate-100" />

              <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">
                {message.message}
              </p>

              <hr className="my-4 border-slate-100" />

              <div className="flex items-center gap-2 text-sm">
                <span className="text-slate-500">Status:</span>
                <Badge color="green">Read</Badge>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-100 flex justify-end shrink-0">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
        </div>

      </div>
    </div>,
    document.body
  );
}
