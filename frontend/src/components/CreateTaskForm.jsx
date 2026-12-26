import React, { useState, useEffect, useContext } from "react";
import styles from "./CreateTaskForm.module.css";
import axios from "axios";
import apiClient from "../api/apiClient";
import { base_url } from "../config/config";
import { useNavigate } from "react-router-dom";
import { AuthContext } from "../context-api/AuthContext";
import TimepickerComponent from "../UI/TimePickerComponent";

const INITIAL_REQUEST_ITEMS = [
  { title: "New data add", num: "", text: "", completed: 0 },
  { title: "No of New Calls", num: "", text: "", completed: 0 },
  { title: "Leads", num: "", text: "", completed: 0 },
  { title: "Demo", num: "", text: "", completed: 0 },
  { title: "Follow Up", num: "", text: "", completed: 0 },
  { title: "Target", num: "", text: "", completed: 0 },
  { title: "Training", num: "", text: "", completed: 0 },
  { title: "Installation", num: "", text: "", completed: 0 },
  { title: "Recovery", num: "", text: "", completed: 0 },
  { title: "Support", num: "", text: "", completed: 0 },
  { title: "Product", num: "", text: "", completed: 0 },
];

const CreateTaskForm = () => {
  const { userLoginId } = useContext(AuthContext);
  const navigate = useNavigate();
  const [membersList, setMembersList] = useState([]);
  const [taskType, setTaskType] = useState("");
  const [selectUserId, setSelectUserId] = useState("");
  const [userAssignProduct, setUserAssignProduct] = useState([]);
  const [taskMode, setTaskMode] = useState("");
  const [deadline, setDeadline] = useState("");
  const [date, setDate] = useState("");
  const [addRequest, setAddRequest] = useState(INITIAL_REQUEST_ITEMS);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const userDetails = await apiClient.get("/users/search-all-user");
        const users = userDetails.data?.data || userDetails.data?.result || [];
        setMembersList(
          users.map((ids) => ({
            id: ids.generateUniqueId,
            name: ids.name,
          }))
        );
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchUsers();
  }, []);

  const handleTimeChange = (time) => {
    if (!time || time === "HH:MM:SS AM/PM") {
      setDeadline("NA");
    } else {
      setDeadline(time);
    }
  };

  useEffect(() => {
    setDate("");
    setTaskType("");
    handleTimeChange("HH:MM:SS AM/PM");

    if (!selectUserId) {
      setUserAssignProduct([]);
      return;
    }

    const fetchAssignProduct = async () => {
      try {
        const result = await apiClient.get(
          `/users/get-userForm/${selectUserId}`
        );
        const data = result.data?.data || result.data?.result;

        setAddRequest((prev) =>
          prev.map((task, index) => {
            const req = data?.request_task?.[index];
            return {
              ...task,
              text: req && req.text !== "" ? req.text : 0,
              num: req && req.num !== "" ? req.num : 0,
            };
          })
        );

        const updatedProd = (data?.product_task || []).map((item) => ({
          title: item.title,
          min: item.min,
          max: item.max,
        }));
        setUserAssignProduct(updatedProd);
      } catch (err) {
        console.log("internal error", err);
      }
    };

    fetchAssignProduct();
  }, [selectUserId]);

  const handleRequestTitleChange = (index, field, value) => {
    setAddRequest((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleProductTitleChange = (index, field, value) => {
    setUserAssignProduct((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const goToPage = () => {
    const hasTarget = addRequest.some((item) => Number(item.num) > 0);
    if (!hasTarget) {
      return alert("Task Mode fields cann't be 0");
    }

    navigate("/search-client", {
      state: {
        userId: selectUserId,
        assignType: taskType,
        from: "assignTask",
        taskMode,
        target: addRequest,
        userProduct: userAssignProduct,
        date,
        deadline,
      },
    });
  };

  const handleSendTask = async () => {
    if (taskMode !== "Request") return alert("Please select request option");
    const isConfirmed = window.confirm(
      "Are you sure to sending task without loading data to user?"
    );
    if (!isConfirmed) return;

    try {
      const result = await axios.post(
        `${base_url}/task/task-assign`,
        {
          assignBy: userLoginId?.userId,
          assignTo: selectUserId,
          taskType,
          target: addRequest,
          taskMode: "Regular",
          productRange: userAssignProduct,
          date,
          deadline,
          directSend: "true",
        },
        { headers: { "Content-Type": "application/json" } }
      );
      alert(result.data.message);
    } catch (err) {
      console.log("internal error", err);
    }
  };

  return (
    <div className={styles.main}>
      <div className={styles.content}>
        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Assignment Details</h3>
          </div>
          <div className={styles.twoColGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="assign-user" className={styles.fieldLabel}>
                User
              </label>
              <select
                id="assign-user"
                className={styles.control}
                value={selectUserId}
                onChange={(e) => setSelectUserId(e.target.value)}
              >
                <option value="">-- Select User --</option>
                {membersList.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.id} ({item.name})
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="assign-task-type" className={styles.fieldLabel}>
                Task Type
              </label>
              <select
                id="assign-task-type"
                className={styles.control}
                value={taskType}
                onChange={(e) => setTaskType(e.target.value)}
              >
                <option value="">-- Select Task Type --</option>
                <option value="REMINDER">Reminder</option>
                <option value="EXCEL">Excel</option>
                <option value="BULK DATA">Bulk Data</option>
              </select>
            </div>
          </div>
        </section>

        <section className={styles.card}>
          <div className={styles.modeRow}>
            <div>
              <h3 className={styles.cardTitle}>Task Mode</h3>
              <span className={styles.cardHint}>
                Select Request to configure targets and notes
              </span>
            </div>
            <label
              className={`${styles.modeOption} ${
                taskMode === "Request" ? styles.modeOptionActive : ""
              }`}
            >
              <input
                type="radio"
                name="taskMode"
                checked={taskMode === "Request"}
                onChange={() => setTaskMode("Request")}
              />
              <span>Request</span>
            </label>
          </div>

          {taskMode === "Request" && (
            <div className={styles.gridTable}>
              <div className={`${styles.requestRow} ${styles.gridHeader}`}>
                <span>Activity</span>
                <span>Target</span>
                <span>Note</span>
              </div>
              {addRequest.map((item, idx) => (
                <div className={styles.requestRow} key={item.title}>
                  <span className={styles.rowTitle}>{item.title}</span>
                  <input
                    type="number"
                    min={0}
                    className={`${styles.control} ${styles.numberInput}`}
                    value={item.num}
                    onChange={(e) =>
                      handleRequestTitleChange(
                        idx,
                        "num",
                        Math.max(0, Number(e.target.value))
                      )
                    }
                  />
                  <input
                    type="text"
                    className={styles.control}
                    value={item.text}
                    onChange={(e) =>
                      handleRequestTitleChange(idx, "text", e.target.value)
                    }
                  />
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.cardHeader}>
            <h3 className={styles.cardTitle}>Product Range</h3>
            <span className={styles.cardHint}>Min &amp; Max limits per product</span>
          </div>

          {userAssignProduct.length > 0 ? (
            <div className={styles.gridTable}>
              <div className={`${styles.productRow} ${styles.gridHeader}`}>
                <span>Product</span>
                <span>Min</span>
                <span>Max</span>
              </div>
              {userAssignProduct.map((item, idx) => (
                <div className={styles.productRow} key={item.title || idx}>
                  <span className={styles.rowTitle}>{item.title}</span>
                  <input
                    type="number"
                    min={0}
                    className={`${styles.control} ${styles.numberInput}`}
                    value={item.min}
                    onChange={(e) =>
                      handleProductTitleChange(
                        idx,
                        "min",
                        Math.max(0, Number(e.target.value))
                      )
                    }
                  />
                  <input
                    type="number"
                    min={0}
                    className={`${styles.control} ${styles.numberInput}`}
                    value={item.max}
                    onChange={(e) =>
                      handleProductTitleChange(
                        idx,
                        "max",
                        Math.max(0, Number(e.target.value))
                      )
                    }
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className={styles.emptyProduct}>
              Select a user above to view and edit product Min / Max limits
            </div>
          )}
        </section>

        <section className={styles.card}>
          <div className={styles.twoColGrid}>
            <div className={styles.fieldGroup}>
              <label htmlFor="assign-uptil-date" className={styles.fieldLabel}>
                Uptil Date
              </label>
              <input
                id="assign-uptil-date"
                type="date"
                className={styles.control}
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className={styles.fieldGroup}>
              <span className={styles.fieldLabel}>Deadline</span>
              <TimepickerComponent
                value={deadline}
                onTimeChange={handleTimeChange}
              />
            </div>
          </div>

          <div className={styles.footerBar}>
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={handleSendTask}
            >
              Send
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={goToPage}
            >
              Next
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default CreateTaskForm;
