import React, { useEffect, useRef } from "react";
import ReactDOM from "react-dom";
import {
  MdCheckCircleOutline,
  MdErrorOutline,
  MdInfoOutline,
  MdWarningAmber,
} from "react-icons/md";
import styles from "./MessagePortal.module.css";

const TYPE_CONFIG = {
  success: {
    title: "Success",
    icon: <MdCheckCircleOutline />,
    className: styles.success,
  },
  error: {
    title: "Error",
    icon: <MdErrorOutline />,
    className: styles.error,
  },
  warning: {
    title: "Warning",
    icon: <MdWarningAmber />,
    className: styles.warning,
  },
  info: {
    title: "Notice",
    icon: <MdInfoOutline />,
    className: styles.info,
  },
};

const MessagePortal = ({
  message1,
  message2,
  title,
  onClose,
  onConfirm,
  confirmText = "Confirm",
  cancelText = "Cancel",
  type = "info",
}) => {
  const boxRef = useRef(null);
  const config = TYPE_CONFIG[type] || TYPE_CONFIG.info;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        onClose?.();
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onClose?.();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  const portalRoot =
    document.getElementById("extra-request-portal") || document.body;

  return ReactDOM.createPortal(
    <div className={styles.overlay} role="dialog" aria-modal="true">
      <div className={`${styles.messageBox} ${config.className}`} ref={boxRef}>
        <div className={styles.header}>
          <span className={styles.iconBadge}>{config.icon}</span>
          <div className={styles.textGroup}>
            <h4 className={styles.title}>{title || config.title}</h4>
            {message1 && <p className={styles.message}>{message1}</p>}
            {message2 && <p className={styles.subMessage}>{message2}</p>}
          </div>
        </div>
        <div className={styles.footer}>
          {onConfirm ? (
            <>
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={onClose}
              >
                {cancelText}
              </button>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={onConfirm}
              >
                {confirmText}
              </button>
            </>
          ) : (
            <button type="button" className={styles.closeBtn} onClick={onClose}>
              Close
            </button>
          )}
        </div>
      </div>
    </div>,
    portalRoot
  );
};

export default MessagePortal;
