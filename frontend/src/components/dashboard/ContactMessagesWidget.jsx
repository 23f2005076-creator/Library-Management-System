import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MessageSquareText, ArrowRight } from "lucide-react";

import Card from "../ui/Card";
import { getAllContactMessages } from "../../services/contactService";

// Compact preview only (top 3 unread) - the full inbox lives at
// /admin/messages (see pages/admin/Messages.jsx). Kept small so the
// dashboard doesn't grow tall; Recent Activity keeps its own scroll area.
export default function ContactMessagesWidget() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    getAllContactMessages({ page: 1, page_size: 3, unread_only: true })
      .then(setData)
      .catch(() => setData({ items: [], unread: 0 }));
  }, []);

  return (
    <Card hover={false} className="mt-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MessageSquareText size={18} className="text-indigo-600" />
          <h3 className="font-bold text-slate-900">Contact Messages</h3>
        </div>
      </div>

      {data === null ? (
        <div className="mt-3 space-y-2">
          <div className="h-4 rounded bg-slate-100 animate-pulse" />
          <div className="h-4 rounded bg-slate-100 animate-pulse w-2/3" />
        </div>
      ) : data.unread === 0 ? (
        <p className="mt-3 text-sm text-slate-500">No unread messages.</p>
      ) : (
        <>
          <p className="mt-2 text-sm text-slate-600">
            <span className="font-semibold text-slate-900">{data.unread}</span> unread message
            {data.unread === 1 ? "" : "s"}
          </p>

          <ul className="mt-3 space-y-2">
            {data.items.map((m) => (
              <li key={m.id} className="flex items-center justify-between gap-2 text-sm">
                <span className="truncate font-medium text-slate-700">{m.subject}</span>
                <span className="shrink-0 text-slate-400">{m.sender.full_name}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <button
        onClick={() => navigate("/admin/messages")}
        className="mt-4 flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition"
      >
        View All Messages
        <ArrowRight size={14} />
      </button>
    </Card>
  );
}
