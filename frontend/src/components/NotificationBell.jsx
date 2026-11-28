import { Bell } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
} from "../services/notificationService";

import NotificationDropdown from "./NotificationDropdown";

function NotificationBell() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);

  const containerRef = useRef(null);

  async function loadNotifications() {
    setError(false);

    try {
      const data = await getNotifications();
      setNotifications(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadNotifications();
  }, []);

  // Close on outside click, so the panel behaves like the app's other
  // dropdown/modal affordances.
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  async function handleRead(id) {
    // Optimistic: the panel should feel instant rather than waiting on
    // a round trip just to dim one row.
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    );

    try {
      await markNotificationRead(id);
    } catch {
      loadNotifications();
      toast.error("Unable to update notification.");
    }
  }

  async function handleMarkAllRead() {
    const previous = notifications;

    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));

    try {
      await markAllNotificationsRead();
    } catch {
      setNotifications(previous);
      toast.error("Unable to mark all as read.");
    }
  }

  const unread = notifications.filter((n) => !n.is_read).length;

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="relative w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition"
      >
        <Bell size={20} />

        {unread > 0 && (
          <span
            className="
              absolute -top-1 -right-1 bg-red-500 text-white rounded-full
              min-w-5 h-5 px-1 text-xs flex items-center justify-center
            "
          >
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <NotificationDropdown
          notifications={notifications}
          loading={loading}
          error={error}
          onRead={handleRead}
          onMarkAllRead={handleMarkAllRead}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

export default NotificationBell;
