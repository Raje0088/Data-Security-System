import React, { useState, useEffect } from "react";
import styles from "./Backup.module.css";
import { base_url } from "../config/config";
import axios from "axios";
import socket from "../socketio/socket";
import {
  IoServerOutline,
  IoCloudUploadOutline,
  IoCloudDownloadOutline,
  IoRefreshOutline,
} from "react-icons/io5";

const Backup = () => {
  const [progress, setProgress] = useState("");
  const [userId, setUserId] = useState("");
  const [userPassword, setUserPassword] = useState("");

  useEffect(() => {
    const handleProgress = (data) => {
      setProgress(
        `Progress: ${data.restoredMB} MB / ${data.totalMB} MB (${data.percent}%)`
      );
    };

    const handleComplete = (msg) => {
      setProgress(msg.message);
    };

    socket.on("restoreProgress", handleProgress);
    socket.on("restoreComplete", handleComplete);

    return () => {
      socket.off("restoreProgress", handleProgress);
      socket.off("restoreComplete", handleComplete);
    };
  }, []);

  const openInput = () => {
    if (!userId || !userPassword) {
      return alert("UserId and Password must required");
    }

    const input = document.createElement("input");
    input.type = "file";
    input.onchange = async (event) => {
      const selectedFile = event.target.files[0];
      if (!selectedFile) return;

      const formdata = new FormData();
      formdata.append("restore", selectedFile);
      formdata.append("userId", userId);
      formdata.append("password", userPassword);

      try {
        const result = await axios.post(
          `${base_url}/backup/restoreBackup`,
          formdata,
          { headers: { "Content-Type": "multipart/form-data" } }
        );
        setProgress(result.data.message);
      } catch (err) {
        console.log("internal error", err);
        alert(err?.response?.data?.message);
      }
    };
    input.click();
  };

  const handleTakeBackup = async () => {
    if (!userId || !userPassword) {
      return alert("UserId and Password must required");
    }

    try {
      const result = await axios.post(
        `${base_url}/backup/takeBackup`,
        { userId, password: userPassword },
        { headers: { "Content-Type": "application/json" } }
      );
      alert(result.data.message);
    } catch (err) {
      console.log("internal error", err);
      alert(err?.response?.data?.message);
    }
  };

  const handleReset = () => {
    setUserId("");
    setUserPassword("");
    setProgress("");
  };

  return (
    <div className={styles.main}>
      <div className={styles.card}>
        <div className={styles.header}>
          <span className={styles.iconBadge}>
            <IoServerOutline />
          </span>
          <h2>Backup Data</h2>
          <p className={styles.subtitle}>
            Enter credentials to create a backup or restore from a file
          </p>
        </div>

        <div className={styles.form}>
          <div className={styles.fieldGroup}>
            <label htmlFor="backup-user-id" className={styles.fieldLabel}>
              UserId
            </label>
            <input
              id="backup-user-id"
              type="text"
              className={styles.input}
              placeholder="Enter User ID"
              value={userId}
              onChange={(e) => setUserId(e.target.value)}
            />
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="backup-password" className={styles.fieldLabel}>
              Password
            </label>
            <input
              id="backup-password"
              type="password"
              className={styles.input}
              placeholder="Enter Password"
              value={userPassword}
              onChange={(e) => setUserPassword(e.target.value)}
            />
          </div>
        </div>

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={openInput}
          >
            <IoCloudUploadOutline />
            Restore
          </button>
          <button
            type="button"
            className={styles.primaryBtn}
            onClick={handleTakeBackup}
          >
            <IoCloudDownloadOutline />
            Backup
          </button>
          <button
            type="button"
            className={styles.ghostBtn}
            onClick={handleReset}
          >
            <IoRefreshOutline />
            Reset
          </button>
        </div>

        {progress.length > 0 && (
          <div className={styles.progressbar}>{progress}</div>
        )}
      </div>
    </div>
  );
};

export default Backup;
