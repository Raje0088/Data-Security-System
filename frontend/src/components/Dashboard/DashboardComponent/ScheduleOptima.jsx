import React, { useContext, useEffect, useState } from "react";
import axios from "axios";
import styles from "./ScheduleOptima.module.css";
import TimePickerComponent from "../../../UI/TimePickerComponent";
import { AuthContext } from "../../../context-api/AuthContext";
import { base_url } from "../../../config/config";

const SCHEDULE_LIST = [
  "New Data Add",
  "No of New Calls",
  "Leads",
  "Demo",
  "Follow Up",
  "Target",
  "Training",
  "Installation",
  "Recovery",
  "Support",
];

const TASK_KEY_MAP = {
  "New Data Add": "new_data_db",
  "No of New Calls": "new_calls_db",
  Leads: "leads_db",
  Demo: "demo_db",
  "Follow Up": "followUp_db",
  Target: "target_db",
  Training: "training_db",
  Installation: "installation_db",
  Recovery: "recovery_db",
  Support: "support_db",
};

const ScheduleOptima = (props) => {
  const { userLoginId } = useContext(AuthContext);
  const userId = props.userLoginId || userLoginId?.userId;

  const [userProduct, setUserProduct] = useState([]);
  const [scheduleData, setScheduleData] = useState({});
  const [showProgress, setShowProgress] = useState({});
  const [showProgressMode, setShowProgressMode] = useState(false);
  const [getSelectedTime, setGetSelectedTime] = useState("");
  const [selectDate, setSelectDate] = useState("");

  useEffect(() => {
    if (!userId) return;
    const fetchUserProducts = async () => {
      try {
        const result = await axios.get(
          `${base_url}/users/search-by-user/${userId}`
        );
        const products = result.data?.result?.assignProduct ?? [];
        setUserProduct(products.map((item) => item.label));
      } catch {
        setUserProduct([]);
      }
    };
    fetchUserProducts();
  }, [userId]);

  useEffect(() => {
    const initialState = userProduct.reduce((acc, product) => {
      acc[product] = SCHEDULE_LIST.reduce((colAcc, col) => {
        colAcc[col] = "";
        return colAcc;
      }, {});
      return acc;
    }, {});
    setScheduleData(initialState);
  }, [userProduct]);

  const handleGoalsShow = async () => {
    try {
      const nextMode = !showProgressMode;
      setShowProgressMode(nextMode);

      if (nextMode && userId) {
        const result = await axios.get(
          `${base_url}/schedule/get-goals/${userId}`
        );
        setSelectDate(result.data?.result?.date_todo_db || "");
        setGetSelectedTime(result.data?.result?.deadline_db || "");
        setShowProgress(result.data?.result?.goals_db || {});
      }
    } catch {
      // Keep UI responsive if no goals are scheduled yet
    }
  };

  const handleTimeChange = (time) => {
    setGetSelectedTime(time);
  };

  const handleScheduleGoals = async () => {
    try {
      const result = await axios.post(`${base_url}/schedule/goal`, {
        userId,
        date: selectDate,
        deadline: getSelectedTime,
        goals: scheduleData,
        time: new Date().toLocaleTimeString(),
      });
      alert(result.data.message);
    } catch (err) {
      const msg = err.response?.data?.message;
      if (msg === "Missing required fields") {
        alert("fields cannot be empty");
      } else if (msg === "goal Schedule already") {
        alert("Goals Schedule already");
      }
    }
  };

  const handleTargetChange = (product, task, val) => {
    setScheduleData((prev) => ({
      ...prev,
      [product]: {
        ...prev[product],
        [task]: val,
      },
    }));
  };

  return (
    <div className={styles.container}>
      {/* Top Toolbar */}
      <div className={styles.toolbar}>
        <div className={styles.titleGroup}>
          <div className={styles.titleRow}>
            <h3 className={styles.title}>Schedule Goal</h3>
            {userId && <span className={styles.userBadge}>{userId}</span>}
          </div>
          <p className={styles.subtitle}>
            Set daily targets for your assigned products
          </p>
        </div>

        <div className={styles.controls}>
          <label className={styles.field}>
            <span className={styles.fieldLabel}>Select Date</span>
            <input
              type="date"
              className={styles.dateInput}
              value={selectDate}
              onChange={(e) => setSelectDate(e.target.value)}
            />
          </label>

          <div className={styles.field}>
            <span className={styles.fieldLabel}>Set Deadline</span>
            <div className={styles.deadlineWrap}>
              {showProgressMode ? (
                <span className={styles.deadlineReadonly}>
                  {getSelectedTime || "—"}
                </span>
              ) : (
                <TimePickerComponent onTimeChange={handleTimeChange} />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Tasks x Assigned Products Matrix */}
      <div className={styles.tableWrap}>
        {userProduct.length === 0 ? (
          <div className={styles.emptyState}>
            No products assigned to schedule targets.
          </div>
        ) : (
          <table className={styles.table}>
            <thead>
              <tr>
                <th className={`${styles.th} ${styles.stickyCol}`}>
                  Task Type
                </th>
                {userProduct.map((product) => (
                  <th className={styles.th} key={product}>
                    {product}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className={styles.tbody}>
              {SCHEDULE_LIST.map((task) => {
                const backendTaskKey = TASK_KEY_MAP[task];
                return (
                  <tr key={task}>
                    <td className={`${styles.td} ${styles.stickyCol}`}>
                      {task}
                    </td>
                    {userProduct.map((product) => {
                      const progress = showProgress?.[product]?.[backendTaskKey];
                      return (
                        <td className={styles.td} key={`${task}-${product}`}>
                          <input
                            type={showProgressMode ? "text" : "number"}
                            min={showProgressMode ? undefined : 0}
                            readOnly={showProgressMode}
                            className={`${styles.targetInput} ${
                              showProgressMode ? styles.targetInputReadonly : ""
                            }`}
                            placeholder="0"
                            value={
                              showProgressMode && progress
                                ? `${progress.completed_db}/${progress.assigned_db}`
                                : scheduleData?.[product]?.[task] || ""
                            }
                            onChange={(e) =>
                              handleTargetChange(product, task, e.target.value)
                            }
                          />
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer Actions */}
      <div className={styles.footer}>
        <button
          type="button"
          className={styles.secondaryBtn}
          onClick={handleGoalsShow}
        >
          {showProgressMode ? "Edit Schedule" : "Refresh"}
        </button>
        <button
          type="button"
          className={styles.primaryBtn}
          onClick={handleScheduleGoals}
        >
          Submit Schedule
        </button>
      </div>
    </div>
  );
};

export default ScheduleOptima;
