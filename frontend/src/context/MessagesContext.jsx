import { useCallback, useEffect, useState } from "react";

import { getContactUnreadCount } from "../services/contactService";
import { useAuth } from "../hooks/useAuth";
import { MessagesContext } from "./MessagesContextObject";

// Admin-only unread Contact Messages count, shared between the sidebar
// badge and the Messages page itself so reading/deleting a message
// updates the badge immediately without a full page refresh (same
// SettingsContext-style pattern as library branding).
export function MessagesProvider({ children }) {
  const { user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  const isAdmin = user?.role?.toUpperCase() === "ADMIN";

  const refreshUnreadCount = useCallback(async () => {
    if (!isAdmin) {
      setUnreadCount(0);
      return;
    }

    try {
      const count = await getContactUnreadCount();
      setUnreadCount(count);
    } catch {
      // Leave whatever count is already showing rather than flashing
      // it to zero on a transient network error.
    }
  }, [isAdmin]);

  useEffect(() => {
    refreshUnreadCount();
  }, [refreshUnreadCount]);

  return (
    <MessagesContext.Provider value={{ unreadCount, refreshUnreadCount }}>
      {children}
    </MessagesContext.Provider>
  );
}
