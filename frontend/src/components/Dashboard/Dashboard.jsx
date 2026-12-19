import styles from "./Dashboard.module.css";
import React, { useRef, useState, useEffect, useContext, useCallback } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import axios from "axios";
import {
  MdOutlineFileDownload,
  MdOutlineUploadFile,
  MdOutlineSchedule,
  MdOutlineAssignment,
  MdOutlineTask,
  MdOutlineStorage,
  MdOutlineNotificationsNone,
  MdOutlineBackup,
  MdOutlineSearch,
  MdOutlineDeleteOutline,
  MdOutlineCalendarMonth,
  MdOutlineCloudUpload,
  MdOutlineCloudDownload,
  MdOutlinePrint,
  MdOutlineSave,
  MdOutlineUpdate,
  MdOutlineTableChart,
  MdOutlineClose,
  MdOutlineRefresh,
  MdOutlineOpenInFull,
  MdOutlinePersonSearch,
  MdOutlineHome,
  MdOutlineAutoGraph,
  MdOutlineSettings,
  MdOutlinePeople,
  MdOutlineStorefront,
  MdOutlinePersonAdd,
  MdOutlineBarChart,
  MdOutlineInsights,
  MdOutlineLightMode,
  MdOutlineDarkMode,
  MdKeyboardDoubleArrowLeft,
  MdKeyboardDoubleArrowRight,
} from "react-icons/md";
import { RiLogoutCircleRLine } from "react-icons/ri";
import MessagePortal from "../../UI/MessagePortal";
import { AuthContext } from "../../context-api/AuthContext";
import { RequestModalContext } from "../../context-api/GlobalModalContext";
import { base_url } from "../../config/config";
import Remainder from "../../Pages/Remainder";
import Backup from "../../Pages/Backup";
import ViewExcel from "../../Pages/ViewExcel";
import AssignWork from "../AssignWork";
import CreateTaskForm from "../CreateTaskForm";
import MasterDatabase from "../MasterDatabase";
import QuickTeritoryFlash from "../QuickTeritoryFlash";
import ReportDashboard from "../Reports/ReportDashboard";
import Setting from "../Setting";
import Analytics from "../Analytics/Analytics";
import UserProgressReport from "../UserProgress/UserProgress";
import UserCreation from "../UserCreation/UserCreation";
import ScheduleOptima from "./DashboardComponent/ScheduleOptima";
import NotificationSlider from "./DashboardComponent/NotificationSlider";
import { useNotificationSlider } from "./DashboardComponent/useNotificationSlider";

const NAV_ITEMS = [
  { id: "home", label: "Home", Icon: MdOutlineHome, to: "/dashboard" },
  { id: "reports", label: "Reports", Icon: MdOutlineAutoGraph, to: "/report" },
  { id: "analytics", label: "Analytics", Icon: MdOutlineInsights, to: "/analytics" },
  { id: "progress", label: "User Progress", Icon: MdOutlineBarChart, to: "/progress" },
  { id: "settings", label: "Settings", Icon: MdOutlineSettings, to: "/setting" },
  { id: "clients", label: "Clients", Icon: MdOutlineStorefront, to: "/client-page" },
  { id: "users", label: "Users", Icon: MdOutlinePeople, to: "/userpage" },
  { id: "register", label: "Create User", Icon: MdOutlinePersonAdd, to: "/register" },
  { id: "search", label: "Client Directory", Icon: MdOutlineSearch, to: "/search-client" },
];

const QUICK_ACTIONS = [
  { id: "Import", label: "Import", Icon: MdOutlineUploadFile },
  { id: "Schedule Optima", label: "Schedule Optima", Icon: MdOutlineSchedule },
  { id: "Assign Task", label: "Assign Task", Icon: MdOutlineAssignment },
  { id: "Assign Work", label: "My Work", Icon: MdOutlineTask },
  { id: "MasterData", label: "Master Data", Icon: MdOutlineStorage },
  {
    id: "Remainder",
    label: "Reminder",
    Icon: MdOutlineNotificationsNone,
    hasBadge: true,
  },
  { id: "quickTeritory", label: "Quick Overview", Icon: MdOutlineAutoGraph },
  { id: "Backup", label: "Backup", Icon: MdOutlineBackup },
];

const DATA_CONTROLS = [
  { id: "Search", label: "Search", Icon: MdOutlineSearch },
  {
    id: "Delete",
    label: "Delete",
    Icon: MdOutlineDeleteOutline,
    danger: true,
  },
  {
    id: "UserConfiguration",
    label: "User Configuration",
    Icon: MdOutlinePersonSearch,
  },
  { id: "Calendar", label: "Calendar", Icon: MdOutlineCalendarMonth },
  { id: "Upload", label: "Upload", Icon: MdOutlineCloudUpload },
  { id: "Download", label: "Download", Icon: MdOutlineCloudDownload },
  { id: "Print", label: "Print", Icon: MdOutlinePrint },
  { id: "Save", label: "Save", Icon: MdOutlineSave },
  { id: "Update", label: "Update", Icon: MdOutlineUpdate },
  { id: "View Excel", label: "View Excel", Icon: MdOutlineTableChart },
];

const DATA_FILTER_OPTIONS = [
  "All Data",
  "Follow-up",
  "Demo",
  "Hot",
  "Payment Due",
  "Product",
  "Won Or Client",
  "Near To Close",
  "Defaulter",
  "Installation/Hosting",
];

const UC_TABS = ["Task", "Assigned", "Not Assigned"];

const TITLE_MAP = {
  Import: "Import Excel",
  "Schedule Optima": "Schedule Optima",
  "Assign Task": "Create Task",
  "Assign Work": "My Work",
  MasterData: "Master Data",
  Remainder: "Reminder",
  quickTeritory: "Quick Overview",
  Backup: "Backup",
  "View Excel": "View Excel",
  UserConfiguration: "User Configuration",
};

const ID_TO_ROUTE = {
  UserConfiguration: "/dashboard/user-configuration",
  Import: "/dashboard/import",
  "Schedule Optima": "/dashboard/schedule-optima",
  "Assign Task": "/dashboard/assign-task",
  "Assign Work": "/dashboard/my-work",
  MasterData: "/dashboard/master-data",
  Remainder: "/dashboard/reminder",
  quickTeritory: "/dashboard/quick-overview",
  Backup: "/dashboard/backup",
  "View Excel": "/dashboard/view-excel",
};

const ROUTE_TO_ID = Object.fromEntries(
  Object.entries(ID_TO_ROUTE).map(([id, route]) => [route, id])
);

const Dashboard = () => {
  const { userLoginId, setUserLoginId } = useContext(AuthContext);
  const {
    remainderTotalCount,
    setRemainderTotalCount,
    remainder,
    setRemainder,
  } = useContext(RequestModalContext);
  const navigate = useNavigate();
  const location = useLocation();
  const fileRef = useRef(null);

  const [navExpanded, setNavExpanded] = useState(false);
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const [isCleared, setIsCleared] = useState(false);
  const isReportPage = location.pathname === "/report";
  const isSettingPage = location.pathname === "/setting";
  const isAnalyticsPage = location.pathname === "/analytics";
  const isProgressPage = location.pathname === "/progress";
  const isUserCreationPage = location.pathname === "/register";
  const isFullPageShell =
    isReportPage ||
    isSettingPage ||
    isAnalyticsPage ||
    isProgressPage ||
    isUserCreationPage;
  const activeId = isCleared
    ? null
    : ROUTE_TO_ID[location.pathname] ?? "UserConfiguration";
  const [activeNavId, setActiveNavId] = useState(
    isReportPage
      ? "reports"
      : isSettingPage
      ? "settings"
      : isAnalyticsPage
      ? "analytics"
      : isProgressPage
      ? "progress"
      : isUserCreationPage
      ? "register"
      : "home"
  );
  const [ucTab, setUcTab] = useState("Task");
  const [ucFilters, setUcFilters] = useState({
    user: "All",
    taskType: "All",
    taskStatus: "All",
    request: "All",
    from: "",
    to: "",
  });
  const [taskList, setTaskList] = useState([]);
  const [checkExtraTask, setCheckExtraTask] = useState(false);
  const [selectRawFile, setSelectRawFile] = useState(null);
  const [importButtonRawDB, setImportButtonRawDB] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("");
  const [portalMsg, setPortalMsg] = useState("");
  const [portalMsg2, setPortalMsg2] = useState("");
  const [portalType, setPortalType] = useState("");

  const {
    notifOpen,
    openSlider,
    closeSlider,
    notifications,
    unreadCount,
    markRead,
    markAllRead,
    clearAll,
  } = useNotificationSlider();

  const fetchRemainder = useCallback(async () => {
    if (!userLoginId?.userId) return;
    try {
      const r = await axios.get(`${base_url}/remainders/remainder`, {
        params: {
          userId: userLoginId.userId,
          roleType: userLoginId.roleType,
        },
      });
      setRemainder(r.data.result);
      setRemainderTotalCount(r.data.result.length);
    } catch (err) {
      console.log("internal error", err);
    }
  }, [userLoginId?.userId, userLoginId?.roleType, setRemainder, setRemainderTotalCount]);

  useEffect(() => {
    fetchRemainder();
  }, [fetchRemainder]);

  useEffect(() => {
    if (!userLoginId?.userId) return;

    const fetchTask = async () => {
      try {
        const r = await axios.get(
          `${base_url}/task/get-assign-task/${userLoginId.userId}`
        );
        setTaskList(r.data?.result || []);
      } catch (err) {
        console.log("internal error", err);
      }
    };

    const fetchExtraTask = async () => {
      try {
        const r = await axios.get(
          `${base_url}/users/searchuser-task-form/${userLoginId.userId}`
        );
        if (r.data.result) {
          setCheckExtraTask(true);
        }
      } catch (err) {
        console.log("internal error", err);
      }
    };

    fetchTask();
    fetchExtraTask();
  }, [userLoginId?.userId]);

  const handleQA = (id) => {
    setIsCleared(false);
    if (ID_TO_ROUTE[id]) {
      navigate(ID_TO_ROUTE[id]);
    }
    setLeftOpen(false);
  };

  const handleDC = (id) => {
    if (id === "Search") {
      navigate("/search-client");
      return;
    }
    setIsCleared(false);
    if (ID_TO_ROUTE[id]) {
      navigate(ID_TO_ROUTE[id]);
    }
    setRightOpen(false);
  };

  const handleLogout = async () => {
    try {
      await axios.post(
        `${base_url}/auth/logout`,
        { userLoginId },
        {
          withCredentials: true,
          headers: { "Content-Type": "application/json" },
        }
      );
      setUserLoginId(null);
    } catch (err) {
      console.log("logout error", err);
    }
    navigate("/login");
  };

  const handleImportFile = async () => {
    if (!selectRawFile) {
      setPortalMsg("Please select a file first");
      setPortalType("error");
      return;
    }
    const fd = new FormData();
    fd.append("uploadExcelSheet", selectRawFile);
    setIsUploading(true);
    setStatusMessage("Uploading…");
    setUploadProgress(0);
    setImportButtonRawDB(true);
    try {
      const up = await axios.post(`${base_url}/raw-data/raw-data-dump`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const filename = up.data.filename;
      setStatusMessage("Processing…");
      const es = new EventSource(
        `${base_url}/raw-data/stream-insert/${filename}?userId=${
          userLoginId?.userId
        }&originalName=${encodeURIComponent(selectRawFile?.name)}`
      );
      es.addEventListener("progress", (e) => {
        const d = JSON.parse(e.data);
        setUploadProgress(d.progress);
        setStatusMessage(`Processing: ${d.progress}%`);
      });
      es.addEventListener("complete", (e) => {
        const d = JSON.parse(e.data);
        setStatusMessage("Done!");
        setPortalMsg("Imported Successfully");
        setPortalMsg2(`Total: ${d.total}`);
        setPortalType("success");
        alert("Upload Complete");
        es.close();
      });
      es.addEventListener("error", (e) => {
        try {
          const d = JSON.parse(e.data);
          setPortalMsg(
            d.errorsDist?.length
              ? `Districts: ${d.errorsDist.join(", ")}`
              : "No district errors"
          );
          setPortalMsg2(
            d.errorsState?.length
              ? `States: ${d.errorsState.join(", ")}`
              : "No state errors"
          );
        } catch {
          // ignore parse errors on stream close
        }
        es.close();
        setStatusMessage("Failed.");
      });
      fileRef.current.value = "";
    } catch (err) {
      setPortalMsg(err.message);
      setPortalType("error");
    }
  };

  const handleSampleFile = () => {
    const a = document.createElement("a");
    a.href = `${base_url}/raw-data/samplefile`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const resetUcFilters = () =>
    setUcFilters({
      user: "All",
      taskType: "All",
      taskStatus: "All",
      request: "All",
      from: "",
      to: "",
    });

  const contentTitle = TITLE_MAP[activeId] ?? (activeId || "Dashboard");
  const ContentIcon =
    [...QUICK_ACTIONS, ...DATA_CONTROLS].find((x) => x.id === activeId)?.Icon ??
    MdOutlineHome;
  const initials = userLoginId?.userName
    ? userLoginId.userName
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "SA";

  return (
    <div className={styles.shell}>
      {/* Nav sidebar — full height */}
      <nav
        className={`${styles.nav} ${
          navExpanded ? styles.navExpanded : styles.navCollapsed
        }`}
      >
        <div className={styles.navToggleRow}>
          {navExpanded && <span className={styles.navMenuLabel}>Menu</span>}
          <button
            className={styles.navToggleBtn}
            onClick={() => setNavExpanded((p) => !p)}
            title={navExpanded ? "Collapse" : "Expand"}
          >
            {navExpanded ? (
              <MdKeyboardDoubleArrowLeft />
            ) : (
              <MdKeyboardDoubleArrowRight />
            )}
          </button>
        </div>
        {NAV_ITEMS.map((navItem) => {
          const NavIcon = navItem.Icon;
          return navItem.to ? (
            <Link
              key={navItem.id}
              to={navItem.to}
              className={`${styles.navItem} ${
                activeNavId === navItem.id ? styles.navItemActive : ""
              }`}
              onClick={() => setActiveNavId(navItem.id)}
              title={navItem.label}
            >
              <span className={styles.navItemIcon}>
                <NavIcon />
              </span>
              {navExpanded && (
                <span className={styles.navItemLabel}>{navItem.label}</span>
              )}
            </Link>
          ) : (
            <button
              key={navItem.id}
              className={`${styles.navItem} ${
                activeNavId === navItem.id ? styles.navItemActive : ""
              }`}
              onClick={() => setActiveNavId(navItem.id)}
              title={navItem.label}
            >
              <span className={styles.navItemIcon}>
                <NavIcon />
              </span>
              {navExpanded && (
                <span className={styles.navItemLabel}>{navItem.label}</span>
              )}
            </button>
          );
        })}
        <div className={styles.navSpacer} />
        <button className={styles.navItem} onClick={handleLogout} title="Logout">
          <span className={styles.navItemIcon}>
            <RiLogoutCircleRLine style={{ color: "#e63946" }} />
          </span>
          {navExpanded && (
            <span className={styles.navItemLabel} style={{ color: "#e63946" }}>
              Logout
            </span>
          )}
        </button>
      </nav>

      {/* Right column */}
      <div className={styles.rightCol}>
        <header className={styles.topbar}>
          <span className={styles.topbarTitle}>
            {isSettingPage
              ? "Settings"
              : isReportPage
              ? "Reports"
              : isAnalyticsPage
              ? "Sales Analytics"
              : isProgressPage
              ? "Performance Dashboard"
              : isUserCreationPage
              ? "Create User"
              : `Dashboard for ${userLoginId?.userName}`}
          </span>
          <button
            className={styles.themePill}
            onClick={() => setDarkMode((p) => !p)}
            title="Toggle theme"
          >
            <MdOutlineLightMode style={{ fontSize: "1rem" }} />
            <span className={styles.themePillTrack}>
              <span
                className={styles.themePillThumb}
                style={{
                  left: darkMode ? "calc(100% - .95rem)" : ".15rem",
                }}
              />
            </span>
            <MdOutlineDarkMode style={{ fontSize: "1rem" }} />
          </button>
          <button
            className={styles.bellBtn}
            aria-label="Notifications"
            onClick={openSlider}
            title="Notifications"
          >
            <MdOutlineNotificationsNone style={{ fontSize: "1.2rem" }} />
            {(remainderTotalCount > 0 || unreadCount > 0) && (
              <span className={styles.bellDot} />
            )}
          </button>
          <span className={styles.avatar}>{initials}</span>
        </header>

        <div className={styles.bodyRow}>
          {!isFullPageShell && (
            <aside
              className={`${styles.quickPanel} ${leftOpen ? styles.isOpen : ""}`}
            >
              <p className={styles.panelHeading}>Quick Actions</p>
              <div className={styles.panelBody}>
                {QUICK_ACTIONS.map((qa) => {
                  const QaIcon = qa.Icon;
                  return (
                    <button
                      key={qa.id}
                      className={`${styles.qaBtn} ${
                        activeId === qa.id ? styles.qaBtnActive : ""
                      }`}
                      onClick={() => handleQA(qa.id)}
                    >
                      <span className={styles.qaIconBox}>
                        <QaIcon />
                      </span>
                      {qa.label}
                      {qa.hasBadge && remainderTotalCount > 0 && (
                        <span className={styles.qaBadge}>
                          {remainderTotalCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}

          <div className={styles.center}>
            {isFullPageShell ? (
              <div className={styles.card}>
                {isReportPage ? (
                  <ReportDashboard />
                ) : isAnalyticsPage ? (
                  <Analytics />
                ) : isProgressPage ? (
                  <UserProgressReport />
                ) : isUserCreationPage ? (
                  <UserCreation />
                ) : (
                  <Setting />
                )}
              </div>
            ) : (
              <div className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.cardTitle}>
                  <span className={styles.cardTitleIcon}>
                    <ContentIcon />
                  </span>
                  {contentTitle}
                </span>
                <div className={styles.cardActions}>
                  <button className={styles.cardActionBtn} title="Expand">
                    <MdOutlineOpenInFull style={{ fontSize: ".875rem" }} />
                  </button>
                  <button
                    className={styles.cardActionBtn}
                    title="Close"
                    onClick={() => setIsCleared(true)}
                  >
                    <MdOutlineClose style={{ fontSize: ".875rem" }} />
                  </button>
                </div>
              </div>

              {activeId === "UserConfiguration" && (
                <>
                  <div className={styles.tabs}>
                    {UC_TABS.map((t) => (
                      <button
                        key={t}
                        className={`${styles.tab} ${
                          ucTab === t ? styles.tabActive : ""
                        }`}
                        onClick={() => setUcTab(t)}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className={styles.cardBody}>
                    <div className={styles.filters}>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>User</label>
                        <select
                          className={styles.select}
                          value={ucFilters.user}
                          onChange={(e) =>
                            setUcFilters((p) => ({ ...p, user: e.target.value }))
                          }
                        >
                          <option>All</option>
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>Task Type</label>
                        <select
                          className={styles.select}
                          value={ucFilters.taskType}
                          onChange={(e) =>
                            setUcFilters((p) => ({
                              ...p,
                              taskType: e.target.value,
                            }))
                          }
                        >
                          <option>All</option>
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>Task Status</label>
                        <select
                          className={styles.select}
                          value={ucFilters.taskStatus}
                          onChange={(e) =>
                            setUcFilters((p) => ({
                              ...p,
                              taskStatus: e.target.value,
                            }))
                          }
                        >
                          <option>All</option>
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>Request</label>
                        <select
                          className={styles.select}
                          value={ucFilters.request}
                          onChange={(e) =>
                            setUcFilters((p) => ({
                              ...p,
                              request: e.target.value,
                            }))
                          }
                        >
                          <option>All</option>
                        </select>
                      </div>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>From</label>
                        <input
                          type="date"
                          className={styles.dateInput}
                          value={ucFilters.from}
                          onChange={(e) =>
                            setUcFilters((p) => ({ ...p, from: e.target.value }))
                          }
                        />
                      </div>
                      <div className={styles.field}>
                        <label className={styles.fieldLabel}>To</label>
                        <input
                          type="date"
                          className={styles.dateInput}
                          value={ucFilters.to}
                          onChange={(e) =>
                            setUcFilters((p) => ({ ...p, to: e.target.value }))
                          }
                        />
                      </div>
                    </div>
                    <div className={styles.filtersFooter}>
                      <button
                        className={styles.resetBtn}
                        onClick={resetUcFilters}
                      >
                        <MdOutlineRefresh style={{ fontSize: "1rem" }} /> Reset
                      </button>
                    </div>
                    <div className={styles.empty}>
                      <img
                        src="/empty-tasks.svg"
                        alt=""
                        className={styles.emptyImg}
                        onError={(e) => {
                          e.target.style.display = "none";
                        }}
                      />
                      <p className={styles.emptyTitle}>No tasks assigned</p>
                      <p className={styles.emptySub}>
                        Assigned tasks will appear here.
                      </p>
                    </div>
                  </div>
                </>
              )}

              {activeId === "Schedule Optima" && (
                <div className={styles.cardBody}>
                  <ScheduleOptima
                    userLoginId={userLoginId?.userId}
                    onCheckExtraTask={() => {}}
                    onShowOpenRequest={checkExtraTask}
                  />
                </div>
              )}

              {activeId === "Assign Task" && (
                <div className={styles.cardBody}>
                  <CreateTaskForm />
                </div>
              )}

              {activeId === "Assign Work" && (
                <div className={styles.cardBody}>
                  <AssignWork taskList={taskList} setTaskList={setTaskList} />
                </div>
              )}

              {activeId === "Import" && (
                <div className={styles.cardBody}>
                  <div className={styles.importSection}>
                    <div className={styles.importHeader}>
                      <h4>Import Excel Sheet (.csv / .xlsx only)</h4>
                      <span
                        style={{
                          color: "var(--erp-muted)",
                          fontSize: "var(--erp-label)",
                        }}
                      >
                        Sample file
                      </span>
                      <MdOutlineFileDownload
                        className={styles.downloadIcon}
                        onClick={handleSampleFile}
                      />
                    </div>
                    <div className={styles.importRow}>
                      <input
                        type="file"
                        accept=".xlsx,.csv"
                        ref={fileRef}
                        onChange={(e) => setSelectRawFile(e.target.files[0])}
                      />
                      <button
                        className={styles.importBtn}
                        disabled={importButtonRawDB}
                        onClick={() => {
                          handleImportFile();
                          setImportButtonRawDB(true);
                        }}
                      >
                        Import
                      </button>
                    </div>
                    {isUploading && (
                      <div className={styles.progressWrap}>
                        <div
                          className={styles.progressBar}
                          style={{ width: `${uploadProgress}%` }}
                        />
                        <span className={styles.progressLabel}>
                          {statusMessage}
                        </span>
                      </div>
                    )}
                    {portalMsg && (
                      <MessagePortal
                        message1={portalMsg}
                        message2={portalMsg2}
                        onClose={() => {
                          setPortalMsg("");
                          setImportButtonRawDB(false);
                        }}
                        type={portalType}
                      />
                    )}
                  </div>
                </div>
              )}

              {activeId === "Remainder" && (
                <div className={styles.cardBody}>
                  <Remainder
                    remainder={remainder}
                    setRemainder={setRemainder}
                    refreshRemainder={fetchRemainder}
                  />
                </div>
              )}

              {activeId === "MasterData" && (
                <div className={styles.cardBody}>
                  <MasterDatabase />
                </div>
              )}

              {activeId === "quickTeritory" && (
                <div className={styles.cardBody}>
                  <QuickTeritoryFlash
                    isOpen={activeId}
                    onClose={() => setIsCleared(true)}
                  />
                </div>
              )}

              {activeId === "Backup" && (
                <div className={styles.cardBody}>
                  <Backup />
                </div>
              )}

              {activeId === "View Excel" && (
                <div className={styles.cardBody}>
                  <ViewExcel />
                </div>
              )}

              {!activeId && (
                <div className={styles.cardBody}>
                  <div className={styles.empty}>
                    <p className={styles.emptyTitle}>Select an action</p>
                    <p className={styles.emptySub}>
                      Choose from Quick Actions or Data Controls.
                    </p>
                  </div>
                </div>
              )}
              </div>
            )}
          </div>

          {!isFullPageShell && (
            <aside
              className={`${styles.dataPanel} ${rightOpen ? styles.isOpen : ""}`}
            >
              <p className={styles.panelHeading}>Data Controls</p>
              <div className={styles.panelBody}>
                <div className={styles.dcSelectWrap}>
                  <select defaultValue="All Data">
                    {DATA_FILTER_OPTIONS.map((o) => (
                      <option key={o}>{o}</option>
                    ))}
                  </select>
                </div>
                {DATA_CONTROLS.map((dc) => {
                  const DcIcon = dc.Icon;
                  return (
                    <button
                      key={dc.id}
                      className={`${styles.dcBtn} ${
                        activeId === dc.id ? styles.dcBtnActive : ""
                      } ${
                        dc.danger && activeId !== dc.id
                          ? styles.dcBtnDanger
                          : ""
                      }`}
                      onClick={() => handleDC(dc.id)}
                    >
                      <span className={styles.dcIconBox}>
                        <DcIcon />
                      </span>
                      {dc.label}
                    </button>
                  );
                })}
              </div>
            </aside>
          )}
        </div>
      </div>

      <NotificationSlider
        isOpen={notifOpen}
        onClose={closeSlider}
        notifications={notifications}
        onMarkRead={markRead}
        onMarkAllRead={markAllRead}
        onClearAll={clearAll}
      />
    </div>
  );
};

export default Dashboard;
