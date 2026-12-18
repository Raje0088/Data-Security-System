import React from "react";
import ReactDOM from "react-dom";
import styles from "./ExtraTaskRequest.module.css";
import { IoCloseOutline } from "react-icons/io5";

const ExtraTaskRequest = ({ onClose, onTaskData }) => {
  if (!onTaskData) return null;

  const isRequestMode =
    onTaskData.taskMode_db === "Request" || onTaskData.taskMode_db === "Regular";

  return ReactDOM.createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h4 className={styles.headerTitle}>
            Task Targets &amp; Notes ({onTaskData.taskMode_db})
          </h4>
          <button
            type="button"
            className={styles.closeIconBtn}
            aria-label="Close"
            onClick={onClose}
          >
            <IoCloseOutline />
          </button>
        </div>

        <div className={styles.body}>
          <div className={styles.metaGrid}>
            <div className={styles.metaPill}>
              <span className={styles.metaLabel}>Assign By</span>
              <span className={styles.metaValue}>
                {onTaskData.assignBy_db || "NA"}
              </span>
            </div>
            <div className={styles.metaPill}>
              <span className={styles.metaLabel}>Assign To</span>
              <span className={styles.metaValue}>
                {onTaskData.assignTo_db || "NA"}
              </span>
            </div>
            <div className={styles.metaPill}>
              <span className={styles.metaLabel}>Uptil Date</span>
              <span className={styles.metaValue}>
                {onTaskData.uptilDate_db || "NA"}
              </span>
            </div>
            <div className={styles.metaPill}>
              <span className={styles.metaLabel}>Deadline</span>
              <span className={styles.metaValue}>
                {onTaskData.deadline_db || "NA"}
              </span>
            </div>
            <div className={styles.metaPill}>
              <span className={styles.metaLabel}>Assign File</span>
              <span className={styles.metaValue}>
                {onTaskData?.excelId_db?.title || "NA"}
              </span>
            </div>
          </div>

          <div>
            <h5 className={styles.sectionTitle}>Task Targets</h5>
            <div className={styles.tableBox}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>{isRequestMode ? "Request" : "Assign Task"}</th>
                    {isRequestMode && <th>Note</th>}
                    <th>Assign</th>
                    <th>Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {onTaskData.taskObj_db?.map((todo, idx) => (
                    <tr key={todo.title || idx}>
                      <td>{todo.title}</td>
                      {isRequestMode && <td>{todo.text || "—"}</td>}
                      <td className={styles.numCell}>{todo.num}</td>
                      <td className={styles.numCell}>{todo.completed}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {onTaskData.productPriceRange_db?.length > 0 && (
            <div>
              <h5 className={styles.sectionTitle}>Product Price Range</h5>
              <div className={styles.tableBox}>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Min Price</th>
                      <th>Max Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {onTaskData.productPriceRange_db.map((todo, idx) => (
                      <tr key={todo.title || idx}>
                        <td>{todo.title}</td>
                        <td className={styles.numCell}>{todo.min}</td>
                        <td className={styles.numCell}>{todo.max}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className={styles.footer}>
          <button type="button" className={styles.closeBtn} onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>,
    document.getElementById("extra-request-portal")
  );
};

export default ExtraTaskRequest;
