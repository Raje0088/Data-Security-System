import { useState, useCallback, useMemo } from "react";
import { MOCK_NOTIFICATIONS } from "../../../mock/notifications";

/**
 * Local state hook for the NotificationSlider using frontend mock data.
 */
export const useNotificationSlider = () => {
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const openSlider = useCallback(() => setNotifOpen(true), []);
  const closeSlider = useCallback(() => setNotifOpen(false), []);

  const markRead = useCallback((id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const markAllRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const clearAll = useCallback(() => {
    setNotifications([]);
  }, []);

  return {
    notifOpen,
    openSlider,
    closeSlider,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    clearAll,
  };
};
