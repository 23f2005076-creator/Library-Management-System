import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Trash2, MailOpen, Mail } from "lucide-react";

import DashboardLayout from "../../layouts/DashboardLayout";
import PageHeader from "../../components/ui/PageHeader";
import Pagination from "../../components/ui/Pagination";
import Badge from "../../components/ui/Badge";

import MessageReadModal from "../../components/admin/MessageReadModal";

import {
  getAllContactMessages,
  deleteContactMessage,
  markContactMessageUnread,
  categoryLabel,
} from "../../services/contactService";
import { formatRelativeTime } from "../../utils/notificationMeta";
import { useMessages } from "../../hooks/useMessages";

export default function Messages() {
  const { refreshUnreadCount } = useMessages();

  const [data, setData] = useState({ items: [], total: 0, unread: 0, page: 1, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(1);
  const [openMessageId, setOpenMessageId] = useState(null);

  const load = async (targetPage = page) => {
    setLoading(true);
    setError(false);

    try {
      const result = await getAllContactMessages({ page: targetPage, page_size: 15 });
      setData(result);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  const handleOpen = (id) => setOpenMessageId(id);

  const handleModalClosed = async () => {
    setOpenMessageId(null);
    // Opening a message marks it read server-side - refresh both the
    // list (badge dot / bold state) and the sidebar's unread count.
    await load(page);
    await refreshUnreadCount();
  };

  const handleMarkUnread = async (id, e) => {
    e.stopPropagation();

    try {
      await markContactMessageUnread(id);
      toast.success("Marked as unread.");
      await load(page);
      await refreshUnreadCount();
    } catch {
      toast.error("Unable to update message.");
    }
  };

  const handleDelete = async (id, e) => {
    e.stopPropagation();

    if (!window.confirm("Delete this message? This cannot be undone.")) return;

    try {
      await deleteContactMessage(id);
      toast.success("Message deleted.");
      await load(page);
      await refreshUnreadCount();
    } catch {
      toast.error("Unable to delete message.");
    }
  };

  return (
    <DashboardLayout>
      <PageHeader
        title="Contact Messages"
        subtitle="Messages sent by members and librarians to the administration team."
      />

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        {data.unread > 0 && (
          <div className="px-6 py-3 bg-indigo-50 border-b border-indigo-100 text-sm font-semibold text-indigo-700">
            {data.unread} Unread
          </div>
        )}

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <p className="p-10 text-center text-sm text-slate-500">
            Unable to load messages.{" "}
            <button onClick={() => load(page)} className="text-indigo-600 font-semibold hover:underline">
              Try again
            </button>
          </p>
        ) : data.items.length === 0 ? (
          <p className="p-10 text-center text-sm text-slate-400">
            No messages yet.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data.items.map((m) => (
              <li
                key={m.id}
                onClick={() => handleOpen(m.id)}
                className={`
                  flex items-center justify-between gap-4 px-6 py-4 cursor-pointer
                  hover:bg-slate-50 transition
                  ${!m.is_read ? "bg-indigo-50/40" : ""}
                `}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      m.is_read ? "bg-transparent" : "bg-indigo-600"
                    }`}
                  />

                  <div className="min-w-0">
                    <p className={`truncate ${m.is_read ? "font-medium text-slate-700" : "font-bold text-slate-900"}`}>
                      {m.subject}
                    </p>
                    <p className="text-sm text-slate-500 mt-0.5">
                      {categoryLabel(m.category)} · {formatRelativeTime(m.created_at)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-sm text-slate-600 hidden sm:block">
                    {m.sender.full_name}
                  </span>

                  <Badge color={m.is_read ? "gray" : "blue"}>
                    {m.is_read ? "Read" : "Unread"}
                  </Badge>

                  <button
                    onClick={(e) => handleMarkUnread(m.id, e)}
                    title={m.is_read ? "Mark as unread" : "Already unread"}
                    disabled={!m.is_read}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-200 transition disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    {m.is_read ? <Mail size={14} /> : <MailOpen size={14} />}
                  </button>

                  <button
                    onClick={(e) => handleDelete(m.id, e)}
                    title="Delete"
                    className="p-2 rounded-lg text-red-500 hover:bg-red-50 transition"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        <div className="px-6 pb-6">
          <Pagination page={data.page} pages={data.pages} onPageChange={setPage} />
        </div>
      </div>

      {openMessageId && (
        <MessageReadModal messageId={openMessageId} onClose={handleModalClosed} />
      )}
    </DashboardLayout>
  );
}
