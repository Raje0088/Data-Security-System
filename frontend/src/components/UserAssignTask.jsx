import React, { useEffect, useState } from "react";
import styles from "./UserAssignTask.module.css";
import apiClient from "../api/apiClient";
import { getUserByIdApi } from "../api/userApi";
import MessagePortal from "../UI/MessagePortal";
import {
  IoTimeOutline,
  IoSaveOutline,
  IoCloseOutline,
} from "react-icons/io5";

const TASK_TITLES = [
  "New Calls",
  "New Data",
  "Leads",
  "Demo",
  "Installation",
  "Training",
  "Target",
  "Recovery",
  "Support",
  "Follow Up",
  "Product",
];

const buildDefaultTasks = (existing = {}) => {
  const tasks = {};
  TASK_TITLES.forEach((title) => {
    tasks[title] = Number(existing[title]) || 0;
  });
  return tasks;
};

const sanitizeNonNegative = (raw) => {
  if (raw === "" || raw === null || raw === undefined) return "";
  const num = Number(raw);
  if (Number.isNaN(num) || num < 0) return 0;
  return num;
};

const UserAssignTask = ({ executiveId }) => {
  const [userHistory, setUserHistory] = useState([]);
  const [selectedHistoryIdx, setSelectedHistoryIdx] = useState(null);
  const [productTargets, setProductTargets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (!executiveId) return;
    let active = true;

    const fetchUserTaskData = async () => {
      setLoading(true);
      try {
        const [user, formRes] = await Promise.all([
          getUserByIdApi(executiveId),
          apiClient.get(`/users/get-userForm/${executiveId}`),
        ]);
        if (!active) return;

        const savedTargets = formRes.data?.data?.productTargets || [];
        const assignedProducts = user?.assignProduct || [];

        // Merge saved targets with all currently assigned products
        const savedByTitle = new Map(savedTargets.map((p) => [p.title, p]));
        const merged = assignedProducts.map((item) => {
          const existing = savedByTitle.get(item.label);
          return {
            title: item.label,
            min: existing ? Number(existing.min) || 0 : 0,
            max: existing ? Number(existing.max) || 0 : 0,
            tasks: buildDefaultTasks(existing?.tasks),
          };
        });

        setProductTargets(merged);
      } catch (err) {
        if (!active) return;
        setMsg({
          text:
            err.response?.data?.message || "Failed to load extra task setup.",
          type: "error",
        });
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchUserTaskData();
    return () => {
      active = false;
    };
  }, [executiveId]);

  const handleTaskChange = (prodIdx, taskTitle, rawValue) => {
    const val = sanitizeNonNegative(rawValue);
    setProductTargets((prev) =>
      prev.map((prod, idx) =>
        idx === prodIdx
          ? { ...prod, tasks: { ...prod.tasks, [taskTitle]: val } }
          : prod
      )
    );
  };

  const handleRangeChange = (prodIdx, field, rawValue) => {
    const val = sanitizeNonNegative(rawValue);
    setProductTargets((prev) =>
      prev.map((prod, idx) =>
        idx === prodIdx ? { ...prod, [field]: val } : prod
      )
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const normalized = productTargets.map((p) => {
        const tasks = {};
        TASK_TITLES.forEach((title) => {
          tasks[title] = Math.max(0, Number(p.tasks?.[title]) || 0);
        });
        return {
          title: p.title,
          min: Math.max(0, Number(p.min) || 0),
          max: Math.max(0, Number(p.max) || 0),
          tasks,
        };
      });

      const res = await apiClient.post("/users/user-task-form", {
        assignToId: executiveId,
        taskType: "extra_task",
        productTargets: normalized,
      });

      setMsg({
        text: res.data?.message || "Extra task saved successfully.",
        type: "success",
      });
    } catch (err) {
      setMsg({
        text:
          err.response?.data?.message ||
          "Error saving extra task. Please try again.",
        type: "error",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleOpenHistory = async () => {
    try {
      const res = await apiClient.get(
        `/users/get-userForm-history/${executiveId}`,
        { params: { limit: 5 } }
      );
      const list = Array.isArray(res.data?.data) ? res.data.data : [];
      if (list.length === 0) {
        setMsg({ text: "No history records found yet.", type: "info" });
        return;
      }
      setUserHistory(list);
      setSelectedHistoryIdx(0);
    } catch (err) {
      setMsg({
        text: err.response?.data?.message || "Failed to load history.",
        type: "error",
      });
    }
  };

  if (loading) {
    return (
      <div className={styles.spinnerWrap}>
        <div className={styles.spinner} />
        <span>Loading task setup...</span>
      </div>
    );
  }

  const activeRecord =
    selectedHistoryIdx !== null ? userHistory[selectedHistoryIdx] : null;

  return (
    <div className={styles.container}>
      <section className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <h4>Assign Task Matrix</h4>
        </div>
        <div className={styles.tableBox}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Task \ Product</th>
                {productTargets.map((prod) => (
                  <th key={prod.title}>{prod.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {TASK_TITLES.map((taskTitle) => (
                <tr key={taskTitle}>
                  <td className={styles.taskName}>{taskTitle}</td>
                  {productTargets.map((prod, prodIdx) => (
                    <td key={`${prod.title}-${taskTitle}`}>
                      <input
                        type="number"
                        min="0"
                        className={styles.numInput}
                        value={prod.tasks?.[taskTitle] ?? 0}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) =>
                          handleTaskChange(prodIdx, taskTitle, e.target.value)
                        }
                        onBlur={(e) => {
                          if (e.target.value === "") {
                            handleTaskChange(prodIdx, taskTitle, 0);
                          }
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={styles.sectionCard}>
        <div className={styles.sectionHeader}>
          <h4>Product Range (Min / Max)</h4>
        </div>
        <div className={styles.tableBox}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Product</th>
                <th>Min</th>
                <th>Max</th>
              </tr>
            </thead>
            <tbody>
              {productTargets.map((prod, prodIdx) => (
                <tr key={prod.title}>
                  <td className={styles.taskName}>{prod.title}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className={styles.numInput}
                      value={prod.min ?? 0}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        handleRangeChange(prodIdx, "min", e.target.value)
                      }
                      onBlur={(e) => {
                        if (e.target.value === "") {
                          handleRangeChange(prodIdx, "min", 0);
                        }
                      }}
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className={styles.numInput}
                      value={prod.max ?? 0}
                      onFocus={(e) => e.target.select()}
                      onChange={(e) =>
                        handleRangeChange(prodIdx, "max", e.target.value)
                      }
                      onBlur={(e) => {
                        if (e.target.value === "") {
                          handleRangeChange(prodIdx, "max", 0);
                        }
                      }}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className={styles.footer}>
        <button
          type="button"
          className={styles.historyBtn}
          onClick={handleOpenHistory}
        >
          <IoTimeOutline />
          History
        </button>
        <button
          type="button"
          className={styles.saveBtn}
          disabled={saving}
          onClick={handleSave}
        >
          <IoSaveOutline />
          {saving ? "Saving..." : "Save"}
        </button>
      </div>

      {userHistory.length > 0 && (
        <div
          className={styles.historyOverlay}
          onClick={() => {
            setUserHistory([]);
            setSelectedHistoryIdx(null);
          }}
        >
          <div
            className={styles.historyCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.historyHeader}>
              <h4>Latest Extra Task History (Top {userHistory.length})</h4>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => {
                  setUserHistory([]);
                  setSelectedHistoryIdx(null);
                }}
              >
                <IoCloseOutline />
              </button>
            </div>

            <div className={styles.historyBody}>
              {/* Clickable 1..5 history selector */}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "8px",
                  marginBottom: "14px",
                }}
              >
                {userHistory.map((item, index) => {
                  const isSelected = selectedHistoryIdx === index;
                  return (
                    <button
                      key={item.id || index}
                      type="button"
                      onClick={() => setSelectedHistoryIdx(index)}
                      style={{
                        padding: "7px 14px",
                        borderRadius: "8px",
                        border: isSelected
                          ? "1px solid var(--erp-brand, #2a9d8f)"
                          : "1px solid var(--erp-border, #e2e6ea)",
                        background: isSelected
                          ? "var(--erp-tint, #e8f5f3)"
                          : "var(--erp-surface, #fff)",
                        color: isSelected
                          ? "var(--erp-heading, #1a1f2e)"
                          : "var(--erp-text, #3d4350)",
                        fontWeight: isSelected ? 600 : 500,
                        fontSize: "13px",
                        cursor: "pointer",
                      }}
                    >
                      {index + 1}. {new Date(item.createdAt).toLocaleString()}
                    </button>
                  );
                })}
              </div>

              {activeRecord && (
                <div className={styles.tableBox}>
                  <table className={styles.table}>
                    <thead>
                      <tr>
                        <th>Assign By</th>
                        <th>Assign To</th>
                        <th>Product</th>
                        <th>Min – Max</th>
                        <th>Task Targets</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(activeRecord.productTargets || []).map((p) => {
                        const nonZeroTasks = Object.entries(p.tasks || {}).filter(
                          ([, count]) => Number(count) > 0
                        );
                        return (
                          <tr key={p.title}>
                            <td>
                              <span className={styles.chipActive}>
                                {activeRecord.assignByCode ||
                                  activeRecord.assignByName ||
                                  "—"}
                              </span>
                            </td>
                            <td>
                              <span className={styles.chipActive}>
                                {activeRecord.assignToCode ||
                                  activeRecord.assignToName ||
                                  "—"}
                              </span>
                            </td>
                            <td className={styles.taskName}>{p.title}</td>
                            <td>
                              {Number(p.min || 0).toLocaleString()} –{" "}
                              {Number(p.max || 0).toLocaleString()}
                            </td>
                            <td>
                              {nonZeroTasks.length > 0 ? (
                                <div className={styles.chipGrid}>
                                  {nonZeroTasks.map(([taskName, count]) => (
                                    <span
                                      key={taskName}
                                      className={styles.chipActive}
                                    >
                                      {taskName}: {count}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                "All 0"
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className={styles.historyFooter}>
              <button
                type="button"
                className={styles.historyBtn}
                onClick={() => {
                  setUserHistory([]);
                  setSelectedHistoryIdx(null);
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {msg && (
        <MessagePortal
          message1={msg.text}
          type={msg.type}
          onClose={() => setMsg(null)}
        />
      )}
    </div>
  );
};

export default UserAssignTask;
