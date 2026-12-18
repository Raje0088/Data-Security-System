import React, { useState, useEffect, useContext, useMemo } from "react";
import styles from "./Remainder.module.css";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { MdOutlineDownloadDone, MdOutlineDeleteOutline } from "react-icons/md";
import { IoHourglassOutline } from "react-icons/io5";
import { base_url } from "../config/config";
import { AuthContext } from "../context-api/AuthContext";

const STAGES = [
  "All",
  "Hot",
  "Follow Up",
  "Demo",
  "Training",
  "Installation",
  "Support",
  "Recovery",
  "Amc",
];

const Remainder = ({ remainder, setRemainder, refreshRemainder }) => {
  const { userLoginId } = useContext(AuthContext);
  const navigate = useNavigate();
  const [remainderDate, setRemainderDate] = useState(null);
  const [filterRemainder, setFilterRemainder] = useState(remainder);
  const [activeStage, setActiveStage] = useState("All");

  const canDelete =
    userLoginId?.roleType === "Superadmin" ||
    userLoginId?.roleType === "Admin";

  const stageCounts = useMemo(() => {
    const counts = { All: remainder.length };
    for (const item of remainder) {
      const stage = item?.stage_db;
      if (stage) {
        counts[stage] = (counts[stage] || 0) + 1;
      }
    }
    return counts;
  }, [remainder]);

  useEffect(() => {
    if (remainderDate === null) return;

    const fetchByDate = async () => {
      try {
        const result = await axios.get(`${base_url}/remainders/status`, {
          params: {
            date: remainderDate,
            userId: userLoginId?.userId,
            roleType: userLoginId?.roleType,
          },
        });
        setFilterRemainder(result.data.result);
        refreshRemainder();
      } catch (err) {
        console.log("interna error", err);
      }
      setRemainderDate(null);
    };

    fetchByDate();
  }, [remainderDate, userLoginId?.userId, userLoginId?.roleType, refreshRemainder]);

  const handleStageSelect = (stage) => {
    setActiveStage(stage);
    setFilterRemainder(
      stage === "All"
        ? remainder
        : remainder.filter((item) => item.stage_db === stage)
    );
  };

  const redirectToClientPage = (id, db, taskId) => {
    const stg = filterRemainder
      .filter((item) => item.client_id === id)
      .map((item) => item.stage_db);

    navigate(db === "Client" ? "/client-page" : "/userpage", {
      state: { id, stg, from: "remainder", taskId },
    });
  };

  const handleDeleteReminder = async (id) => {
    if (!window.confirm("Are you sure to delete this reminder?")) return;

    try {
      const res = await axios.delete(`${base_url}/remainders/rem-del/${id}`);
      alert(res.data.message);
      setRemainder(remainder.filter((item) => item._id !== id));
      setFilterRemainder((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      console.log("internal error", err);
    }
  };

  return (
    <div className={styles.main}>
      <div className={styles.toolbar}>
        <div className={styles.filterGroup}>
          {STAGES.map((stage) => {
            const count = stageCounts[stage] || 0;
            const isActive = activeStage === stage;
            return (
              <button
                key={stage}
                type="button"
                className={`${styles.filterBtn} ${
                  isActive ? styles.filterBtnActive : ""
                }`}
                onClick={() => handleStageSelect(stage)}
              >
                <span>{stage}</span>
                {count > 0 && <span className={styles.countBadge}>{count}</span>}
              </button>
            );
          })}
        </div>

        <input
          type="date"
          className={styles.dateInput}
          value={remainderDate || ""}
          onChange={(e) => setRemainderDate(e.target.value)}
        />
      </div>

      <div className={styles.tableWrapper}>
        {filterRemainder.length > 0 ? (
          <table className={styles.tables}>
            <thead>
              <tr>
                <th>Sr No</th>
                <th>Client Id</th>
                <th>Client Name</th>
                <th>Product</th>
                <th>Stage</th>
                <th>Date</th>
                <th>Time</th>
                <th>Action</th>
                <th className={styles.align}>Status</th>
                <th>User Id</th>
                {canDelete && <th className={styles.align}>Delete</th>}
              </tr>
            </thead>
            <tbody>
              {filterRemainder.map((item, idx) => (
                <tr key={item._id}>
                  <td className={styles.srNo}>{idx + 1}</td>
                  <td title="Click to view">
                    <span
                      className={styles.clientLink}
                      onClick={() =>
                        redirectToClientPage(
                          item.client_id,
                          item.database_db,
                          item.taskId_db
                        )
                      }
                    >
                      {item.client_id || "NA"}
                    </span>
                  </td>
                  <td
                    className={
                      item.client_name_db ? styles.clientName : styles.mutedText
                    }
                  >
                    {item.client_name_db || "NA"}
                  </td>
                  <td>
                    {item.product_db ? (
                      <span className={styles.productTag}>
                        {item.product_db}
                      </span>
                    ) : (
                      <span className={styles.mutedText}>NA</span>
                    )}
                  </td>
                  <td>
                    <span className={styles.stageBadge}>
                      {item.stage_db || "NA"}
                    </span>
                  </td>
                  <td className={styles.dateCell}>{item.date_db || "NA"}</td>
                  <td className={styles.timeCell}>{item.time_db || "NA"}</td>
                  <td>
                    <span className={styles.actionPill}>
                      {item.operation_db || "NA"}
                    </span>
                  </td>
                  <td className={styles.align}>
                    <span
                      className={`${styles.statusBadge} ${
                        item.status_db === true
                          ? styles.statusDone
                          : styles.statusPending
                      }`}
                      title={item.status_db === true ? "Completed" : "Pending"}
                    >
                      {item.status_db === true ? (
                        <MdOutlineDownloadDone />
                      ) : (
                        <IoHourglassOutline />
                      )}
                    </span>
                  </td>
                  <td className={styles.userBadge}>
                    {item.userId_db || "NA"}
                  </td>
                  {canDelete && (
                    <td className={styles.align}>
                      <button
                        type="button"
                        className={styles.deleteBtn}
                        title="Delete reminder"
                        onClick={() => handleDeleteReminder(item._id)}
                      >
                        <MdOutlineDeleteOutline />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <div className={styles.emptyState}>No Reminder Set</div>
        )}
      </div>
    </div>
  );
};

export default Remainder;
