import React, { useState, useEffect, useContext } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./AssignWork.module.css";
import axios from "axios";
import apiClient from "../api/apiClient";
import { getUserByIdApi } from "../api/userApi";
import { base_url } from "../config/config";
import { AuthContext } from "../context-api/AuthContext";
import { MdOutlineDownloadDone } from "react-icons/md";
import { IoHourglassOutline, IoCloseOutline } from "react-icons/io5";
import { BiSolidShow } from "react-icons/bi";
import { HiArrowRightStartOnRectangle } from "react-icons/hi2";
import { IoMdClose } from "react-icons/io";
import ExtraTaskRequest from "./Dashboard/DashboardComponent/ExtraTaskRequest";

const INITIAL_FILTERS = {
  taskStatus: "Pending",
  request: "",
  taskType: "",
  userId: "",
  dateFrom: "",
  dateTo: "",
};

const RESET_FILTERS = {
  taskStatus: "",
  request: "",
  taskType: "",
  userId: "",
  dateFrom: "",
  dateTo: "",
};

const AssignWork = ({ taskList, setTaskList }) => {
  const navigate = useNavigate();
  const { userLoginId } = useContext(AuthContext);
  const [refresh, setRefresh] = useState(false);
  const [selectTaskIndex, setSelectTaskIndex] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("task");
  const [showExcelList, setShowExcelList] = useState(false);
  const [selectedClients, setSelectedClients] = useState([]);
  const [excelData, setExcelData] = useState([]);
  const [assignDataList, setAssignDataList] = useState([]);
  const [filteredBy, setFilteredBy] = useState(INITIAL_FILTERS);

  useEffect(() => {
    const fetchTask = async () => {
      try {
        const result = await apiClient.get(
          `/task/get-assign-task/${userLoginId?.userId}`,
          { params: { ...filteredBy } }
        );
        setTaskList(result.data.result);
      } catch (err) {
        console.log("internal error", err);
      }
    };
    fetchTask();
  }, [filteredBy, refresh, userLoginId?.userId, setTaskList]);

  const handleStartTask = (clientIds, assignBy, assignTo, taskId) => {
    const idsArray = clientIds.map((ids) => ids.id);
    navigate("/client-page", {
      state: {
        from: "assignWork",
        ids: idsArray,
        assignBy,
        assignTo,
        taskId,
      },
    });
  };

  const handleChange = (name, value) => {
    setFilteredBy((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleRequest = async (status, taskId) => {
    const confirmed = window.confirm("Would you like to proceed request?");
    if (!confirmed) return;

    try {
      await apiClient.get("/task/task-request", {
        params: { status, taskId },
      });
    } catch (err) {
      console.log("internal error", err);
    }
    setRefresh((prev) => !prev);
  };

  const handleExcelView = async () => {
    try {
      const userObj = await getUserByIdApi(userLoginId?.userId);
      setAssignDataList(userObj?.master_data_db || {});
    } catch (err) {
      console.log("internal error", err);
    }
  };

  const showExcelData = async (dumpId) => {
    try {
      const result = await axios.get(
        `${base_url}/raw-data/excel-data/${dumpId}`
      );
      setExcelData(result.data.result || []);
    } catch (err) {
      console.log("internal error", err);
    }
  };

  const handleViewExcelSelectAll = () => {
    if (selectedClients.length === excelData?.length) {
      setSelectedClients([]);
    } else {
      setSelectedClients(excelData.map((item) => item.client_id));
    }
  };

  const handleCheckboxChange = (clientId) => {
    setSelectedClients((prev) =>
      prev.includes(clientId)
        ? prev.filter((id) => id !== clientId)
        : [...prev, clientId]
    );
  };

  const handleRedirectClient = () => {
    if (selectedClients.length === 0) {
      return alert("Please select at least one client");
    }
    navigate("/client-page", {
      state: { selectedClients, from: "userConfiguration" },
    });
  };

  return (
    <div className={styles.main}>
      <div className={styles.tabBar}>
        <div className={styles.tabGroup}>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === "task" ? styles.tabBtnActive : ""
            }`}
            onClick={() => setActiveTab("task")}
          >
            <span>Tasks</span>
            <span className={styles.tabBadge}>{taskList?.length || 0}</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${
              activeTab === "assign" ? styles.tabBtnActive : ""
            }`}
            onClick={() => {
              setActiveTab("assign");
              handleExcelView();
            }}
          >
            <span>Data &amp; Territories</span>
          </button>
        </div>
      </div>

      {activeTab === "task" && (
        <>
          <div className={styles.filterBar}>
            <div className={styles.filterFields}>
              <div className={styles.fieldGroup}>
                <label htmlFor="filter-request" className={styles.fieldLabel}>
                  Request
                </label>
                <select
                  id="filter-request"
                  className={styles.control}
                  value={filteredBy.request}
                  onChange={(e) => handleChange("request", e.target.value)}
                >
                  <option value="">All</option>
                  <option value="Accept">Accept</option>
                  <option value="Reject">Reject</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="filter-task-type" className={styles.fieldLabel}>
                  Task Type
                </label>
                <select
                  id="filter-task-type"
                  className={styles.control}
                  value={filteredBy.taskType}
                  onChange={(e) => handleChange("taskType", e.target.value)}
                >
                  <option value="">All</option>
                  <option value="REMINDER">Reminder</option>
                  <option value="EXCEL">Excel</option>
                  <option value="">Bulk Data</option>
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label
                  htmlFor="filter-task-status"
                  className={styles.fieldLabel}
                >
                  Task Status
                </label>
                <select
                  id="filter-task-status"
                  className={styles.control}
                  value={filteredBy.taskStatus}
                  onChange={(e) => handleChange("taskStatus", e.target.value)}
                >
                  <option value="">All</option>
                  <option value="Completed">Completed</option>
                  <option value="Pending">Pending</option>
                </select>
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="filter-from" className={styles.fieldLabel}>
                  From
                </label>
                <input
                  id="filter-from"
                  type="date"
                  className={styles.control}
                  value={filteredBy.dateFrom}
                  onChange={(e) => handleChange("dateFrom", e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label htmlFor="filter-to" className={styles.fieldLabel}>
                  To
                </label>
                <input
                  id="filter-to"
                  type="date"
                  className={styles.control}
                  value={filteredBy.dateTo}
                  onChange={(e) => handleChange("dateTo", e.target.value)}
                />
              </div>
            </div>

            <button
              type="button"
              className={styles.resetBtn}
              onClick={() => setFilteredBy(RESET_FILTERS)}
            >
              <IoCloseOutline />
              Reset
            </button>
          </div>

          <div className={styles.sectionBody}>
            <div className={styles.tableWrapper}>
              {taskList?.length > 0 ? (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Sr No</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th className={styles.alignCenter}>Request Status</th>
                      <th>Assign By</th>
                      <th>Assign To</th>
                      <th>Task Mode</th>
                      <th>Task Type</th>
                      <th className={styles.alignRight}>Completed</th>
                      <th className={styles.alignRight}>Pending</th>
                      <th className={styles.alignRight}>Total Client</th>
                      <th className={styles.alignCenter}>Status</th>
                      <th className={styles.alignCenter}>View</th>
                      <th className={styles.alignCenter}>Note</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taskList.map((item, idx) => {
                      const isStartDisabled =
                        item.request_status_db === "Pending" ||
                        item.request_status_db === "Reject" ||
                        item.task_status_db === "Cancel";

                      return (
                        <tr key={item._id || idx}>
                          <td className={styles.srNo}>{idx + 1}</td>
                          <td className={styles.dateCell}>
                            {item.createdAt?.split("T")[0]}
                          </td>
                          <td className={styles.timeCell}>
                            {item.createdAt?.split("T")[1]?.split(".")[0]}
                          </td>
                          <td className={styles.alignCenter}>
                            {item.request_status_db === "Pending" ? (
                              <div className={styles.requestActions}>
                                <button
                                  type="button"
                                  className={styles.acceptBtn}
                                  onClick={() =>
                                    handleRequest("Accept", item._id)
                                  }
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  className={styles.rejectBtn}
                                  onClick={() =>
                                    handleRequest("Reject", item._id)
                                  }
                                >
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <span
                                className={`${styles.statusPill} ${
                                  item.request_status_db === "Accept"
                                    ? styles.statusAccepted
                                    : styles.statusRejected
                                }`}
                              >
                                {item.request_status_db}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className={styles.userTag}>
                              {item.assignBy_db}
                            </span>
                          </td>
                          <td>
                            <span className={styles.userTag}>
                              {item.assignTo_db}
                            </span>
                          </td>
                          <td>
                            <span className={styles.pillTag}>
                              {item.taskMode_db}
                            </span>
                          </td>
                          <td title={item.excelId_db?.title || ""}>
                            <span className={styles.userTag}>
                              {item.taskType_db}
                            </span>
                          </td>
                          <td className={`${styles.numCell} ${styles.alignRight}`}>
                            {item.completed_db}
                          </td>
                          <td className={`${styles.numCell} ${styles.alignRight}`}>
                            {item.pending_db}
                          </td>
                          <td className={`${styles.numCell} ${styles.alignRight}`}>
                            {item.total_task_db}
                          </td>
                          <td
                            title={
                              item.task_status_db === "Cancel"
                                ? "Cancel by SA/Admin"
                                : item.task_status_db
                            }
                            className={styles.alignCenter}
                          >
                            <span
                              className={`${styles.statusIcon} ${
                                item.task_status_db === "Completed"
                                  ? styles.statusDone
                                  : item.task_status_db === "Pending"
                                  ? styles.statusPending
                                  : styles.statusCancel
                              }`}
                            >
                              {item.task_status_db === "Completed" ? (
                                <MdOutlineDownloadDone />
                              ) : item.task_status_db === "Pending" ? (
                                <IoHourglassOutline />
                              ) : (
                                <IoMdClose />
                              )}
                            </span>
                          </td>
                          <td className={styles.alignCenter}>
                            <button
                              type="button"
                              className={styles.iconActionBtn}
                              disabled={isStartDisabled}
                              title="Start Task"
                              onClick={() =>
                                handleStartTask(
                                  item.task_client_id,
                                  item.assignBy_db,
                                  item.assignTo_db,
                                  item._id
                                )
                              }
                            >
                              <HiArrowRightStartOnRectangle />
                            </button>
                          </td>
                          <td className={styles.alignCenter}>
                            <button
                              type="button"
                              className={styles.noteBtn}
                              title="View Task Targets & Notes"
                              onClick={() => {
                                setSelectTaskIndex(idx);
                                setIsModalOpen(true);
                              }}
                            >
                              <BiSolidShow />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className={styles.emptyState}>No Tasks Found</div>
              )}
            </div>
          </div>
        </>
      )}

      {activeTab === "assign" && (
        <div className={styles.sectionBody}>
          <section className={styles.resourceCard}>
            <div className={styles.resourceHeader}>
              <h4>Assigned Excel Sheets</h4>
            </div>
            {assignDataList?.excelId && assignDataList?.excelId !== "NA" ? (
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Sr No</th>
                    <th>Excel Name</th>
                    <th>Excel Title</th>
                    <th className={styles.alignCenter}>View</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className={styles.srNo}>1</td>
                    <td>{assignDataList?.excelId?.title || "NA"}</td>
                    <td>{assignDataList?.excelId?.excelId || "NA"}</td>
                    <td className={styles.alignCenter}>
                      <button
                        type="button"
                        className={styles.showBtn}
                        onClick={() => {
                          setShowExcelList(true);
                          showExcelData(assignDataList?.excelId?.excelId);
                        }}
                      >
                        Show
                      </button>
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className={styles.emptyState}>No Excel Sheet Assigned</div>
            )}
          </section>

          <section className={styles.resourceCard}>
            <div className={styles.resourceHeader}>
              <h4>Assigned Territories</h4>
            </div>
            {assignDataList?.productPermissions?.length > 0 ? (
              <div className={styles.territoryList}>
                {assignDataList.productPermissions.map((place, i) => (
                  <div key={place.productName || i} className={styles.productCard}>
                    <div className={styles.productTitleBar}>
                      {place.productName}
                    </div>
                    {place.region?.map((area, idx) => (
                      <div key={area.stateName || idx} className={styles.stateRow}>
                        <div className={styles.stateBadgeWrap}>
                          <span>{area.stateName}</span>
                          <span className={styles.countChip}>
                            {area.totalCnt}
                          </span>
                        </div>
                        <div className={styles.districtChips}>
                          {area?.districts?.map((dist, k) => (
                            <span
                              key={dist.districtName || k}
                              className={styles.districtChip}
                            >
                              <span>{dist.districtName}</span>
                              <span className={styles.districtChipCount}>
                                {dist.totalDistCnt}
                              </span>
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.emptyState}>No Territories Assigned</div>
            )}
          </section>
        </div>
      )}

      {isModalOpen && (
        <ExtraTaskRequest
          onTaskData={taskList[selectTaskIndex]}
          onClose={() => setIsModalOpen(false)}
        />
      )}

      {showExcelList && (
        <div
          className={styles.popupOverlay}
          onClick={() => setShowExcelList(false)}
        >
          <div
            className={styles.popupModal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={styles.popupHeader}>
              <h4>Assigned Excel Data</h4>
              <button
                type="button"
                className={styles.popupCloseBtn}
                aria-label="Close"
                onClick={() => setShowExcelList(false)}
              >
                <IoCloseOutline />
              </button>
            </div>

            <div className={styles.popupBody}>
              {excelData?.length > 0 ? (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>
                        <label className={styles.selectAllLabel}>
                          <input
                            type="checkbox"
                            className={styles.checkboxInput}
                            checked={
                              selectedClients.length === excelData.length &&
                              excelData.length > 0
                            }
                            onChange={handleViewExcelSelectAll}
                          />
                          <span>Select All ({selectedClients.length})</span>
                        </label>
                      </th>
                      <th>SrNo</th>
                      <th>Client Id</th>
                      <th>Shop Name</th>
                      <th>Client Name</th>
                      <th>Email 1</th>
                      <th>Email 2</th>
                      <th>Address</th>
                      <th>Pincode</th>
                      <th>District</th>
                      <th>State</th>
                      <th>Mobile 1</th>
                      <th>Mobile 2</th>
                      <th>Mobile 3</th>
                      <th>FollowUp</th>
                    </tr>
                  </thead>
                  <tbody>
                    {excelData.map((item, idx) => (
                      <tr
                        key={item.client_id || idx}
                        className={
                          item.database_status_db === "user_db"
                            ? styles.rowUserDb
                            : item.database_status_db === "client_db"
                            ? styles.rowClientDb
                            : ""
                        }
                        onClick={() => handleCheckboxChange(item.client_id)}
                      >
                        <td onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            className={styles.checkboxInput}
                            checked={selectedClients.includes(item.client_id)}
                            onChange={() => handleCheckboxChange(item.client_id)}
                          />
                        </td>
                        <td className={styles.srNo}>{idx + 1}</td>
                        <td>{item.client_id}</td>
                        <td>{item.optical_name1_db}</td>
                        <td>{item.client_name_db}</td>
                        <td>{item.email_1_db}</td>
                        <td>{item.email_2_db}</td>
                        <td>{item.address_1_db}</td>
                        <td>{item.pincode_db}</td>
                        <td>{item.district_db}</td>
                        <td>{item.state_db}</td>
                        <td>{item.mobile_1_db}</td>
                        <td>{item.mobile_2_db}</td>
                        <td>{item.mobile_3_db}</td>
                        <td>{item.Followup}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className={styles.emptyState}>No Excel Records Found</div>
              )}
            </div>

            <div className={styles.popupFooter}>
              <span className={styles.fieldLabel}>
                {selectedClients.length} selected
              </span>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={handleRedirectClient}
              >
                View Selected
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssignWork;
