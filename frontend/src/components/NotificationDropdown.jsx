import { useNavigate } from "react-router-dom";
import { CheckCheck } from "lucide-react";

import { getNotificationMeta, formatRelativeTime } from "../utils/notificationMeta";

function NotificationDropdown({
  notifications,
  loading,
  error,
  onRead,
  onMarkAllRead,
  onClose,
}) {
  const navigate = useNavigate();

  const handleClick = (notification) => {
    if (!notification.is_read) {
      onRead(notification.id);
    }

    const { to } = getNotificationMeta(notification.title);

    if (to) {
      navigate(to);
      onClose?.();
    }
  };

  return (
    <div
      className="
        absolute right-0 mt-3 z-50
        w-[min(24rem,calc(100vw-2rem))]
        bg-white rounded-xl shadow-xl border border-slate-200
        flex flex-col
        max-h-[28rem]
      "
    >
      <div className="p-4 border-b border-slate-100 flex items-center justify-between shrink-0">
        <h3 className="font-bold text-lg text-slate-900">Notifications</h3>

        {notifications.some((n) => !n.is_read) && (
          <button
            onClick={onMarkAllRead}
            className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition"
          >
            <CheckCheck size={14} />
            Mark all as read
          </button>
        )}
      </div>

      <div className="overflow-y-auto">
        {loading ? (
          <div className="p-5 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-lg bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <p className="p-6 text-center text-sm text-slate-500">
            Unable to load notifications.
          </p>
        ) : notifications.length === 0 ? (
          <p className="p-6 text-center text-sm text-slate-500">
            You're all caught up.
          </p>
        ) : (
          notifications.map((notification) => {
            const { icon: Icon, color } = getNotificationMeta(notification.title);

            return (
              <div
                key={notification.id}
                onClick={() => handleClick(notification)}
                className={`
                  p-4 border-b border-slate-50 last:border-b-0 cursor-pointer
                  hover:bg-slate-50 transition-colors flex gap-3
                  ${!notification.is_read ? "bg-indigo-50/60" : ""}
                `}
              >
                <div className={`shrink-0 mt-0.5 ${color}`}>
                  <Icon size={18} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <h4 className="font-semibold text-sm text-slate-900 truncate">
                      {notification.title}
                    </h4>

                    {!notification.is_read && (
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0" />
                    )}
                  </div>

                  <p className="text-sm text-slate-600 mt-0.5 line-clamp-2">
                    {notification.message}
                  </p>

                  <p className="text-xs text-slate-400 mt-1">
                    {formatRelativeTime(notification.created_at)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default NotificationDropdown;
