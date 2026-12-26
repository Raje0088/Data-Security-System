import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdOutlineLock, MdOutlineHome } from "react-icons/md";
import styles from "./AccessDenied.module.css";

const REDIRECT_SECONDS = 4;

const AccessDenied = ({ moduleLabel = "this section" }) => {
  const navigate = useNavigate();
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_SECONDS);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    const timer = setTimeout(() => {
      navigate("/dashboard", { replace: true });
    }, REDIRECT_SECONDS * 1000);

    return () => {
      clearInterval(interval);
      clearTimeout(timer);
    };
  }, [navigate]);

  return (
    <div className={styles.page}>
      <div className={styles.card} role="alert">
        <span className={styles.badge}>
          <MdOutlineLock />
        </span>
        <h2 className={styles.title}>Access Denied</h2>
        <p className={styles.message}>
          You do not have permission to access {moduleLabel}.
        </p>
        <p className={styles.countdown}>
          Redirecting to Dashboard in <strong>{secondsLeft}</strong>s...
        </p>
        <button
          type="button"
          className={styles.btn}
          onClick={() => navigate("/dashboard", { replace: true })}
        >
          <MdOutlineHome />
          Go to Dashboard Now
        </button>
      </div>
    </div>
  );
};

export default AccessDenied;
