import React, { useEffect, useState, useContext } from "react";
import styles from "./UserAssignTask.module.css";
import axios from "axios";
import { base_url } from "../config/config";
import { AuthContext } from "../context-api/AuthContext";
import {
  IoTimeOutline,
  IoSaveOutline,
  IoCloseOutline,
} from "react-icons/io5";

const INITIAL_TASKS = [
  { title: "New Calls", num: "" },
  { title: "New Data", num: "" },
  { title: "Leads", num: "" },
  { title: "Demo", num: "" },
  { title: "Installation", num: "" },
  { title: "Training", num: "" },
  { title: "Target", num: "" },
  { title: "Recovery", num: "" },
  { title: "Support", num: "" },
  { title: "Follow Up", num: "" },
  { title: "Product", num: "" },
];

const INITIAL_REQUESTS = [
  { title: "New Calls", num: "", text: "" },
  { title: "New data", num: "", text: "" },
  { title: "Leads", num: "", text: "" },
  { title: "Demo", num: "", text: "" },
  { title: "Follow Up", num: "", text: "" },
  { title: "Target", num: "", text: "" },
  { title: "Training", num: "", text: "" },
  { title: "Installation", num: "", text: "" },
  { title: "Recovery", num: "", text: "" },
  { title: "Support", num: "", text: "" },
  { title: "Product", num: "", text: "" },
];

const UserAssignTask = ({ executiveId }) => {
  const { userLoginId } = useContext(AuthContext);
  const [userHistory, setUserHistory] = useState([]);
  const [addTask, setAddTask] = useState(INITIAL_TASKS);
  const [addRequest, setAddRequest] = useState(INITIAL_REQUESTS);
  const [userAssignProduct, setUserAssignProduct] = useState([]);
  const [taskProductMatrix, setTaskProductMatrix] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!executiveId) return;

    const fetchUserTaskData = async () => {
      setLoading(true);
      try {
        const initialResult = await axios.get(
          `${base_url}/users/search-by-user/${executiveId}`
        );
        const user = initialResult.data.result;

        const result = await axios.get(
          `${base_url}/users/get-userForm/${executiveId}`
        );
        const data = result.data.result;

        if (Array.isArray(data?.task_product_matrix_db)) {
          const transformed = {};
          data.task_product_matrix_db.forEach((task) => {
            transformed[task.taskTitle] = {};
            task.products.forEach((p) => {
              transformed[task.taskTitle][p.productTitle] = p.num || 0;
            });
          });
          setTaskProductMatrix(transformed);
        } else {
          setTaskProductMatrix({});
        }

        setAddTask((prev) =>
          prev.map((task, index) => {
            const apiTask = data?.assign_task?.[index];
            return {
              ...task,
              num: apiTask && apiTask.num !== "" ? apiTask.num : 0,
            };
          })
        );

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

        if (!data?.product_task) {
          const initProd = (user?.assignProduct || []).map((item) => ({
            title: item.label,
            min: 0,
            max: 0,
          }));
          setUserAssignProduct(initProd);
        } else {
          setUserAssignProduct(
            data.product_task.map((item) => ({
              ...item,
              min: item.min || 0,
              max: item.max || 0,
            }))
          );
        }
      } catch (err) {
        console.log("internal error", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserTaskData();
  }, [executiveId]);

  useEffect(() => {
    if (userAssignProduct.length > 0 && addTask.length > 0) {
      setTaskProductMatrix((prev) => {
        if (Object.keys(prev).length > 0) return prev;
        const matrix = {};
        addTask.forEach((task) => {
          matrix[task.title] = {};
          userAssignProduct.forEach((prod) => {
            matrix[task.title][prod.title] = 0;
          });
        });
        return matrix;
      });
    }
  }, [userAssignProduct, addTask]);

  const handleMatrixChange = (taskTitle, productTitle, value) => {
    setTaskProductMatrix((prev) => ({
      ...prev,
      [taskTitle]: {
        ...prev[taskTitle],
        [productTitle]: Math.max(0, Number(value)),
      },
    }));
  };

  const handleProductTitleChange = (index, field, value) => {
    setUserAssignProduct((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleSaveUser = async () => {
    try {
      await axios.post(`${base_url}/users/user-task-form`, {
        assignTask: addTask,
        requestTask: addRequest,
        productTask: userAssignProduct,
        assignById: userLoginId?.userId,
        assignToId: executiveId,
        deadline: "",
        date: "",
        taskProductMatrix,
        selectedExcel: { title: "", excelId: "" },
      });
      alert("User data saved successfully!");
    } catch (err) {
      console.error("Error saving user data", err);
      alert("Error saving user data. Please try again.");
    }
  };

  const handleOpenUserHistory = async () => {
    try {
      const result = await axios.get(
        `${base_url}/users/get-userForm-history/${executiveId}`
      );
      setUserHistory(result.data.result || []);
    } catch (err) {
      console.log("internal error", err);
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
                {userAssignProduct.map((prod, i) => (
                  <th key={prod.title || i}>{prod.title}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {addTask.map((task, i) => (
                <tr key={task.title || i}>
                  <td className={styles.taskName}>{task.title}</td>
                  {userAssignProduct.map((prod, j) => (
                    <td key={prod.title || j}>
                      <input
                        type="number"
                        min="0"
                        className={styles.numInput}
                        value={taskProductMatrix[task.title]?.[prod.title] || 0}
                        onChange={(e) =>
                          handleMatrixChange(
                            task.title,
                            prod.title,
                            e.target.value
                          )
                        }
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
              {userAssignProduct.map((item, idx) => (
                <tr key={item.title || idx}>
                  <td className={styles.taskName}>{item.title}</td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className={styles.numInput}
                      value={item.min}
                      onChange={(e) =>
                        handleProductTitleChange(
                          idx,
                          "min",
                          Math.max(0, Number(e.target.value))
                        )
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className={styles.numInput}
                      value={item.max}
                      onChange={(e) =>
                        handleProductTitleChange(
                          idx,
                          "max",
                          Math.max(0, Number(e.target.value))
                        )
                      }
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
          onClick={handleOpenUserHistory}
        >
          <IoTimeOutline />
          History
        </button>
        <button
          type="button"
          className={styles.saveBtn}
          onClick={handleSaveUser}
        >
          <IoSaveOutline />
          Save
        </button>
      </div>

      {userHistory.length > 0 && (
        <div
          className={styles.historyOverlay}
          onClick={() => setUserHistory([])}
        >
          <div
            className={styles.historyCard}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.historyHeader}>
              <h4>
                User Task Assign History ({userHistory.length})
              </h4>
              <button
                type="button"
                className={styles.closeBtn}
                onClick={() => setUserHistory([])}
              >
                <IoCloseOutline />
              </button>
            </div>

            <div className={styles.historyBody}>
              <div className={styles.tableBox}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Sr No</th>
                      <th>Assign By</th>
                      <th>Assign To</th>
                      <th>Assign Task</th>
                      <th>Request Task</th>
                      <th>Product Task</th>
                      <th>Created At</th>
                    </tr>
                  </thead>
                  <tbody>
                    {userHistory.map((item, index) => (
                      <tr key={item._id || index}>
                        <td>{index + 1}</td>
                        <td>
                          <span className={styles.chipActive}>
                            {item.assignById_db}
                          </span>
                        </td>
                        <td>
                          <span className={styles.chipActive}>
                            {item.assignToId_db}
                          </span>
                        </td>
                        <td>
                          {item.assign_task?.length > 0 ? (
                            <div className={styles.chipGrid}>
                              {item.assign_task.map((task, i) => (
                                <span
                                  key={i}
                                  className={
                                    Number(task.num) > 0
                                      ? styles.chipActive
                                      : styles.chip
                                  }
                                >
                                  {task.title}: {task.num || 0}
                                </span>
                              ))}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {item.request_task?.length > 0 ? (
                            <div className={styles.chipGrid}>
                              {item.request_task.map((req, i) => (
                                <span
                                  key={i}
                                  className={
                                    Number(req.num) > 0
                                      ? styles.chipActive
                                      : styles.chip
                                  }
                                >
                                  {req.title}: {req.text || 0} ({req.num || 0})
                                </span>
                              ))}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td>
                          {item.product_task?.length > 0 ? (
                            <div className={styles.chipGrid}>
                              {item.product_task.map((p, i) => (
                                <span key={i} className={styles.chipActive}>
                                  {p.title}:{" "}
                                  {Number(p.min || 0).toLocaleString()} –{" "}
                                  {Number(p.max || 0).toLocaleString()}
                                </span>
                              ))}
                            </div>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className={styles.historyTime}>
                          {new Date(item.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className={styles.historyFooter}>
              <button
                type="button"
                className={styles.historyBtn}
                onClick={() => setUserHistory([])}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserAssignTask;
