import React, { useState } from "react";
import styles from "./ReportDashboard.module.css";
import DataReport from "./DataReport.jsx";
import EmployeeReport from "./EmployeeReport.jsx";
import ProgressReport from "./ProgressReport.jsx";
import PaymentReport from "./PaymentReport.jsx";
import { IoPrintOutline } from "react-icons/io5";

const REPORT_TABS = [
  { id: "data", label: "Data" },
  { id: "progress", label: "Progress" },
  { id: "employee", label: "User" },
  { id: "payment", label: "Payment" },
];

const ReportDashboard = () => {
  const [selectComponent, setSelectComponent] = useState("data");

  return (
    <div className={styles.main}>
      <div className={styles.topBar}>
        <div className={styles.headerRow}>
          <h2 className={styles.title}>Reports</h2>
          <button
            type="button"
            className={styles.printBtn}
            onClick={() => window.print()}
          >
            <IoPrintOutline />
            Print Table
          </button>
        </div>

        <div className={styles.tabRow}>
          <div className={styles.tabGroup}>
            {REPORT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`${styles.tabBtn} ${
                  selectComponent === tab.id ? styles.tabBtnActive : ""
                }`}
                onClick={() => setSelectComponent(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={styles.contentArea}>
        {selectComponent === "data" && <DataReport />}
        {selectComponent === "progress" && <ProgressReport />}
        {selectComponent === "employee" && <EmployeeReport />}
        {selectComponent === "payment" && <PaymentReport />}
      </div>
    </div>
  );
};

export default ReportDashboard;
