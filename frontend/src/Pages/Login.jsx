import React, { useContext, useState } from "react";
import axios from "axios";
import { setCachedAccessToken } from "../api/apiClient";
import { useNavigate } from "react-router-dom";
import {
  MdOutlineLock,
  MdOutlineVisibility,
  MdOutlineVisibilityOff,
} from "react-icons/md";
import styles from "./Login.module.css";
import MessagePortal from "../UI/MessagePortal";
import { AuthContext } from "../context-api/AuthContext";
import { base_url } from "../config/config";

const ROLE_ROUTES = {
  Superadmin: "/dashboard",
  Admin: "/dashboard",
  Executive: "/dashboard",
};

const Login = () => {
  const { setUserLoginId } = useContext(AuthContext);
  const navigate = useNavigate();

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!userId.trim()) {
      setMessage("UserId required");
      return;
    }
    if (!password) {
      setMessage("Password required");
      return;
    }

    setIsLoading(true);
    try {
      const result = await axios.post(
        `${base_url}/auth/login`,
        { userId, password },
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );

      const masterData = result.data.masterData;
      if (result.data.accessToken) {
        setCachedAccessToken(result.data.accessToken);
        const userData = await axios.get(`${base_url}/auth/decode`, {
          withCredentials: true,
          headers: {
            Authorization: `Bearer ${result.data.accessToken}`,
          },
        });

        const finalUser = {
          ...userData.data.userData,
          masterData,
        };
        setUserLoginId(finalUser);
        navigate(ROLE_ROUTES[finalUser.roleType] || "/dashboard");
      }
    } catch (err) {
      if (err?.response?.data?.message) {
        setMessage(err.response.data.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={styles.page}>
      <form onSubmit={handleSubmit} className={styles.card}>
        <div className={styles.header}>
          <span className={styles.brandBadge}>
            <MdOutlineLock />
          </span>
          <h2 className={styles.title}>Sign In</h2>
          <p className={styles.subtitle}>
            Enter your credentials to access your dashboard
          </p>
        </div>

        <div className={styles.fields}>
          <div className={styles.field}>
            <label htmlFor="userid" className={styles.label}>
              User ID
            </label>
            <input
              type="text"
              className={styles.input}
              id="userid"
              placeholder="Enter your User ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
              autoComplete="username"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password" className={styles.label}>
              Password
            </label>
            <div className={styles.inputWrap}>
              <input
                type={showPassword ? "text" : "password"}
                className={`${styles.input} ${styles.inputPassword}`}
                id="password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
              />
              <button
                type="button"
                className={styles.eyeBtn}
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <MdOutlineVisibilityOff />
                ) : (
                  <MdOutlineVisibility />
                )}
              </button>
            </div>
          </div>
        </div>

        <button
          type="submit"
          className={styles.submitBtn}
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <span className={styles.spinner} />
              Signing in…
            </>
          ) : (
            "Login"
          )}
        </button>

        {message && (
          <MessagePortal
            message1={message}
            onClose={() => setMessage("")}
          />
        )}
      </form>
    </div>
  );
};

export default Login;
