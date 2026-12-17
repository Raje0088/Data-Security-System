import React, { useEffect, useMemo, useState } from "react";
import {
  MdOutlineNotificationsNone,
  MdOutlineClose,
  MdOutlineAssignment,
  MdOutlineAdminPanelSettings,
  MdOutlineLocationOn,
  MdOutlineDoneAll,
} from "react-icons/md";
import styles from "./NotificationSlider.module.css";

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "tasks", label: "Tasks" },
  { id: "regions", label: "Regions" },
];

const getTypeMeta = (type) => {
  switch (type) {
    case "superadmin_task":
      return { Icon: MdOutlineAdminPanelSettings, iconClass: styles.iconSuperAdmin };
    case "region_assign":
      return { Icon: MdOutlineLocationOn, iconClass: styles.iconRegion };
    case "task_assign":
    default:
      return { Icon: MdOutlineAssignment, iconClass: styles.iconTask };
  }
};

const NotificationSlider = ({
  isOpen,
  onClose,
  notifications = [],
  onMarkRead,
  onMarkAllRead,
  onClearAll,
}) => {
  const [activeTab, setActiveTab] = useState("all");

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    switch (activeTab) {
      case "unread":
        return notifications.filter((n) => !n.read);
      case "tasks":
        return notifications.filter(
          (n) => n.type === "task_assign" || n.type === "superadmin_task"
        );
      case "regions":
        return notifications.filter((n) => n.type === "region_assign");
      case "all":
      default:
        return notifications;
    }
  }, [notifications, activeTab]);

  return (
    <>
      <div
        className={`${styles.backdrop} ${isOpen ? styles.backdropOpen : ""}`}
        onClick={onClose}
        aria-hidden={!isOpen}
      />

      <aside
        className={`${styles.slider} ${isOpen ? styles.sliderOpen : ""}`}
        role="dialog"
        aria-label="Notifications"
        aria-hidden={!isOpen}
      >
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <span className={styles.headerIcon}>
              <MdOutlineNotificationsNone />
            </span>
            <h2 className={styles.title}>Notifications</h2>
            {unreadCount > 0 && (
              <span className={styles.unreadBadge}>{unreadCount}</span>
            )}
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.markAllBtn}
              onClick={onMarkAllRead}
              disabled={unreadCount === 0}
              title="Mark all as read"
            >
              <MdOutlineDoneAll style={{ fontSize: "0.95rem" }} />
              Mark all read
            </button>
            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              aria-label="Close notifications"
              title="Close"
            >
              <MdOutlineClose />
            </button>
          </div>
        </div>

        <div className={styles.tabs} role="tablist" aria-label="Filter notifications">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`${styles.tab} ${
                activeTab === tab.id ? styles.tabActive : ""
              }`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.id === "unread" && unreadCount > 0 ? ` (${unreadCount})` : ""}
            </button>
          ))}
        </div>

        <div className={styles.list}>
          {filteredNotifications.length === 0 ? (
            <div className={styles.empty}>
              <span className={styles.emptyIcon}>
                <MdOutlineNotificationsNone />
              </span>
              <p className={styles.emptyTitle}>No notifications</p>
              <p className={styles.emptySub}>
                {activeTab === "unread"
                  ? "You are all caught up."
                  : "Assigned tasks and region updates will appear here."}
              </p>
            </div>
          ) : (
            filteredNotifications.map((item) => {
              const { Icon, iconClass } = getTypeMeta(item.type);
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.item} ${
                    !item.read ? styles.itemUnread : ""
                  }`}
                  onClick={() => onMarkRead?.(item.id)}
                >
                  <span className={`${styles.iconBox} ${iconClass}`}>
                    <Icon />
                  </span>

                  <div className={styles.itemBody}>
                    <div className={styles.itemTop}>
                      <span className={styles.itemTitle}>{item.title}</span>
                      {!item.read && <span className={styles.unreadDot} />}
                    </div>

                    <p className={styles.itemMessage}>{item.message}</p>

                    <div className={styles.itemMeta}>
                      {item.assignedBy && (
                        <span className={styles.metaTag}>
                          By {item.assignedBy}
                        </span>
                      )}
                      {item.region && (
                        <span className={styles.metaTag}>
                          {item.region}
                        </span>
                      )}
                      {item.priority === "high" && (
                        <span
                          className={`${styles.metaTag} ${styles.metaTagPriority}`}
                        >
                          High Priority
                        </span>
                      )}
                      <span className={styles.timestamp}>{item.timestamp}</span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        <div className={styles.footer}>
          <span className={styles.footerCount}>
            {notifications.length} total{" "}
            {notifications.length === 1 ? "notification" : "notifications"}
          </span>
          <button
            type="button"
            className={styles.clearBtn}
            onClick={onClearAll}
            disabled={notifications.length === 0}
          >
            Clear all
          </button>
        </div>
      </aside>
    </>
  );
};

export default NotificationSlider;
