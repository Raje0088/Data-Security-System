import styles from "./AdminDashboard.module.css";
import React, { useRef, useState, useEffect, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  MdOutlineFileDownload, MdOutlineUploadFile, MdOutlineSchedule,
  MdOutlineAssignment, MdOutlineTask, MdOutlineStorage, MdOutlineBarChart,
  MdOutlineNotificationsNone, MdOutlineBackup, MdOutlineSearch,
  MdOutlineDeleteOutline, MdOutlineCalendarMonth, MdOutlineCloudUpload,
  MdOutlineCloudDownload, MdOutlinePrint, MdOutlineSave, MdOutlineUpdate,
  MdOutlineTableChart, MdOutlineClose, MdOutlineRefresh, MdOutlineOpenInFull,
  MdOutlinePersonSearch, MdOutlineHome, MdOutlineAutoGraph, MdOutlineSettings,
  MdOutlineDescription, MdOutlinePeople, MdOutlineLightMode, MdOutlineDarkMode,
  MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight,
} from "react-icons/md";
import { RiLogoutCircleRLine } from "react-icons/ri";
import MessagePortal from "../../../UI/MessagePortal";
import { AuthContext } from "../../../context-api/AuthContext";
import { base_url } from "../../../config/config";
import Remainder from "../../../Pages/Remainder";
import AssignWork from "../../AssignWork";
import CreateTaskForm from "../../CreateTaskForm";
import ScheduleOptima from "../DashboardComponent/ScheduleOptima";
import QuickTeritoryFlash from "../../QuickTeritoryFlash";
import NotificationSlider from "../DashboardComponent/NotificationSlider";
import { useNotificationSlider } from "../DashboardComponent/useNotificationSlider";

const NAV_ITEMS = [
  { id:"home",      label:"Home",      Icon:MdOutlineHome,        to:"/admin-dashboard" },
  { id:"reports",   label:"Reports",   Icon:MdOutlineAutoGraph,   to:"/report" },
  { id:"settings",  label:"Settings",  Icon:MdOutlineSettings,    to:"/setting" },
  { id:"documents", label:"Documents", Icon:MdOutlineDescription, to:null },
  { id:"users",     label:"Users",     Icon:MdOutlinePeople,      to:"/userpage" },
  { id:"search",    label:"Search",    Icon:MdOutlineSearch,      to:"/search-client" },
  { id:"refresh",   label:"Refresh",   Icon:MdOutlineRefresh,     to:null },
];
const QUICK_ACTIONS = [
  { id:"Import",          label:"Import",          Icon:MdOutlineUploadFile },
  { id:"Schedule Optima", label:"Schedule Optima", Icon:MdOutlineSchedule },
  { id:"Assign Task",     label:"Assign Task",     Icon:MdOutlineTask },
  { id:"MasterData",      label:"Master Data",     Icon:MdOutlineStorage },
  { id:"Report",          label:"Report",          Icon:MdOutlineBarChart },
  { id:"Remainder",       label:"Reminder",        Icon:MdOutlineNotificationsNone, hasBadge:true },
  { id:"Backup",          label:"Backup",          Icon:MdOutlineBackup },
];
const DATA_CONTROLS = [
  { id:"Search",            label:"Search",             Icon:MdOutlineSearch },
  { id:"Delete",            label:"Delete",             Icon:MdOutlineDeleteOutline, danger:true },
  { id:"UserConfiguration", label:"User Configuration", Icon:MdOutlinePersonSearch },
  { id:"Calendar",          label:"Calendar",           Icon:MdOutlineCalendarMonth },
  { id:"Upload",            label:"Upload",             Icon:MdOutlineCloudUpload },
  { id:"Download",          label:"Download",           Icon:MdOutlineCloudDownload },
  { id:"Print",             label:"Print",              Icon:MdOutlinePrint },
  { id:"Save",              label:"Save",               Icon:MdOutlineSave },
  { id:"Update",            label:"Update",             Icon:MdOutlineUpdate },
  { id:"View Excel",        label:"View Excel",         Icon:MdOutlineTableChart },
];
const DATA_FILTER_OPTIONS = ["All Data","Follow-up","Demo","Hot","Payment Due","Product","Won Or Client","Near To Close","Defaulter","Installation/Hosting"];
const UC_TABS = ["Task","Assigned","Not Assigned"];

const AdminDashboard = () => {
  const { userLoginId, setUserLoginId } = useContext(AuthContext);
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [navExpanded,  setNavExpanded]  = useState(false);
  const [leftOpen,     setLeftOpen]     = useState(false);
  const [rightOpen,    setRightOpen]    = useState(false);
  const [darkMode,     setDarkMode]     = useState(false);
  const [activeId,     setActiveId]     = useState("UserConfiguration");
  const [activeNavId,  setActiveNavId]  = useState("home");
  const [ucTab,        setUcTab]        = useState("Task");
  const [ucFilters,    setUcFilters]    = useState({ user:"All",taskType:"All",taskStatus:"All",request:"All",from:"",to:"" });
  const [remainder,            setRemainder]            = useState([]);
  const [remainderTotalCount,  setRemainderTotalCount]  = useState(0);
  const [taskList,             setTaskList]             = useState([]);
  const [checkExtraTask,       setCheckExtraTask]       = useState(false);
  const [selectRawFile,        setSelectRawFile]        = useState(null);
  const [importButtonRawDB,    setImportButtonRawDB]    = useState(false);
  const [isUploading,          setIsUploading]          = useState(false);
  const [uploadProgress,       setUploadProgress]       = useState(0);
  const [statusMessage,        setStatusMessage]        = useState("");
  const [portalMsg,            setPortalMsg]            = useState("");
  const [portalMsg2,           setPortalMsg2]           = useState("");
  const [portalType,           setPortalType]           = useState("");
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

  useEffect(() => {
    if (!userLoginId?.userId) return;
    axios.get(`${base_url}/task/get-clientids-assign-by-to/${userLoginId.userId}`)
      .then(r => setTaskList(r.data.result)).catch(() => {});
  }, [userLoginId?.userId]);

  const fetchRemainder = async () => {
    if (!userLoginId?.userId) return;
    try {
      const r = await axios.get(`${base_url}/remainders/remainder`, { params:{ userId:userLoginId.userId, roleType:userLoginId.roleType } });
      setRemainder(r.data.result); setRemainderTotalCount(r.data.result.length);
    } catch {}
  };
  useEffect(() => { fetchRemainder(); }, [userLoginId?.userId]);

  const handleQA = (id) => {
    if (id==="Report") { navigate("/report"); return; }
    if (id==="Backup") { navigate("/backup"); return; }
    setActiveId(id); setLeftOpen(false);
  };
  const handleDC = (id) => {
    if (id==="Search")     { navigate("/search-client"); return; }
    if (id==="View Excel") { navigate("/view-excel");    return; }
    setActiveId(id); setRightOpen(false);
  };
  const handleLogout = async () => {
    try { await axios.post(`${base_url}/auth/logout`, { userLoginId }, { withCredentials:true, headers:{"Content-Type":"application/json"} }); setUserLoginId(null); } catch {}
    navigate("/login");
  };
  const handleImportFile = async () => {
    if (!selectRawFile) { setPortalMsg("Please select a file first"); setPortalType("error"); return; }
    const fd = new FormData(); fd.append("uploadExcelSheet", selectRawFile);
    setIsUploading(true); setStatusMessage("Uploading…"); setUploadProgress(0); setImportButtonRawDB(true);
    try {
      const up = await axios.post(`${base_url}/raw-data/raw-data-dump`, fd, { headers:{"Content-Type":"multipart/form-data"} });
      const filename = up.data.filename; setStatusMessage("Processing…");
      const es = new EventSource(`${base_url}/raw-data/stream-insert/${filename}?userId=${userLoginId?.userId}&originalName=${encodeURIComponent(selectRawFile?.name)}`);
      es.addEventListener("progress", e => { const d=JSON.parse(e.data); setUploadProgress(d.progress); setStatusMessage(`Processing: ${d.progress}%`); });
      es.addEventListener("complete", e => { const d=JSON.parse(e.data); setStatusMessage("Done!"); setPortalMsg("Imported Successfully"); setPortalMsg2(`Total: ${d.total}`); setPortalType("success"); alert("Upload Complete"); es.close(); });
      es.addEventListener("error",    e => { try { const d=JSON.parse(e.data); setPortalMsg(d.errorsDist?.length?`Districts: ${d.errorsDist.join(", ")}`:"No district errors"); setPortalMsg2(d.errorsState?.length?`States: ${d.errorsState.join(", ")}`:"No state errors"); } catch {} es.close(); setStatusMessage("Failed."); });
      fileRef.current.value = "";
    } catch (err) { setPortalMsg(err.message); setPortalType("error"); }
  };
  const handleSampleFile = () => { const a=document.createElement("a"); a.href=`${base_url}/raw-data/samplefile`; document.body.appendChild(a); a.click(); document.body.removeChild(a); };
  const resetUcFilters = () => setUcFilters({ user:"All",taskType:"All",taskStatus:"All",request:"All",from:"",to:"" });

  const TITLE_MAP = { Import:"Import Excel","Schedule Optima":"Schedule Optima","Assign Task":"Create Task",MasterData:"Master Data",Remainder:"Reminder",UserConfiguration:"User Configuration" };
  const contentTitle = TITLE_MAP[activeId] ?? (activeId||"Dashboard");
  const ContentIcon  = [...QUICK_ACTIONS,...DATA_CONTROLS].find(x=>x.id===activeId)?.Icon ?? MdOutlineHome;
  const initials = userLoginId?.userName ? userLoginId.userName.split(" ").map(w=>w[0]).slice(0,2).join("").toUpperCase() : "RH";

  return (
    <div className={styles.shell}>

      {/* ══ ZONE 1: dark nav sidebar — full height, leftmost ══ */}
      <nav className={`${styles.nav} ${navExpanded ? styles.navExpanded : styles.navCollapsed}`}>
        <div className={styles.navToggleRow}>
          {navExpanded && <span className={styles.navMenuLabel}>Menu</span>}
          <button className={styles.navToggleBtn} onClick={() => setNavExpanded(p=>!p)}
            title={navExpanded ? "Collapse" : "Expand"}>
            {navExpanded ? <MdKeyboardDoubleArrowLeft /> : <MdKeyboardDoubleArrowRight />}
          </button>
        </div>
        {NAV_ITEMS.map(({ id,label,Icon,to }) =>
          to ? (
            <Link key={id} to={to}
              className={`${styles.navItem} ${activeNavId===id ? styles.navItemActive : ""}`}
              onClick={() => setActiveNavId(id)} title={label}>
              <span className={styles.navItemIcon}><Icon /></span>
              {navExpanded && <span className={styles.navItemLabel}>{label}</span>}
            </Link>
          ) : (
            <button key={id}
              className={`${styles.navItem} ${activeNavId===id ? styles.navItemActive : ""}`}
              onClick={() => setActiveNavId(id)} title={label}>
              <span className={styles.navItemIcon}><Icon /></span>
              {navExpanded && <span className={styles.navItemLabel}>{label}</span>}
            </button>
          )
        )}
        <div className={styles.navSpacer} />
        <button className={styles.navItem} onClick={handleLogout} title="Logout">
          <span className={styles.navItemIcon}><RiLogoutCircleRLine style={{ color:"#e63946" }} /></span>
          {navExpanded && <span className={styles.navItemLabel} style={{ color:"#e63946" }}>Logout</span>}
        </button>
      </nav>

      {/* ══ RIGHT COLUMN: topbar on top, then panels below ══ */}
      <div className={styles.rightCol}>

        {/* TOPBAR — only right of the nav */}
        <header className={styles.topbar}>
          <span className={styles.topbarTitle}>Dashboard for {userLoginId?.userName}</span>
          <button className={styles.themePill} onClick={() => setDarkMode(p=>!p)} title="Toggle theme">
            <MdOutlineLightMode style={{ fontSize:"1rem" }} />
            <span className={styles.themePillTrack}>
              <span className={styles.themePillThumb} style={{ left: darkMode ? "calc(100% - .95rem)" : ".15rem" }} />
            </span>
            <MdOutlineDarkMode style={{ fontSize:"1rem" }} />
          </button>
          <button
            className={styles.bellBtn}
            aria-label="Notifications"
            onClick={openSlider}
            title="Notifications"
          >
            <MdOutlineNotificationsNone style={{ fontSize:"1.2rem" }} />
            {(remainderTotalCount > 0 || unreadCount > 0) && <span className={styles.bellDot} />}
          </button>
          <span className={styles.avatar}>{initials}</span>
        </header>

        {/* BODY ROW: quick-actions | center | data-controls */}
        <div className={styles.bodyRow}>

          {/* Zone 2 — Quick Actions */}
          <aside className={`${styles.quickPanel} ${leftOpen ? styles.isOpen : ""}`}>
            <p className={styles.panelHeading}>Quick Actions</p>
            <div className={styles.panelBody}>
              {QUICK_ACTIONS.map(({ id,label,Icon,hasBadge }) => (
                <button key={id}
                  className={`${styles.qaBtn} ${activeId===id ? styles.qaBtnActive : ""}`}
                  onClick={() => handleQA(id)}>
                  <span className={styles.qaIconBox}><Icon /></span>
                  {label}
                  {hasBadge && remainderTotalCount > 0 && <span className={styles.qaBadge}>{remainderTotalCount}</span>}
                </button>
              ))}
            </div>
          </aside>

          {/* Zone 3 — Center */}
          <div className={styles.center}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.cardTitle}>
                  <span className={styles.cardTitleIcon}><ContentIcon /></span>
                  {contentTitle}
                </span>
                <div className={styles.cardActions}>
                  <button className={styles.cardActionBtn} title="Expand"><MdOutlineOpenInFull style={{ fontSize:".875rem" }} /></button>
                  <button className={styles.cardActionBtn} title="Close" onClick={() => setActiveId(null)}><MdOutlineClose style={{ fontSize:".875rem" }} /></button>
                </div>
              </div>

              {activeId==="UserConfiguration" && (<>
                <div className={styles.tabs}>
                  {UC_TABS.map(t => <button key={t} className={`${styles.tab} ${ucTab===t ? styles.tabActive : ""}`} onClick={() => setUcTab(t)}>{t}</button>)}
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.filters}>
                    <div className={styles.field}><label className={styles.fieldLabel}>User</label><select className={styles.select} value={ucFilters.user} onChange={e => setUcFilters(p=>({...p,user:e.target.value}))}><option>All</option></select></div>
                    <div className={styles.field}><label className={styles.fieldLabel}>Task Type</label><select className={styles.select} value={ucFilters.taskType} onChange={e => setUcFilters(p=>({...p,taskType:e.target.value}))}><option>All</option></select></div>
                    <div className={styles.field}><label className={styles.fieldLabel}>Task Status</label><select className={styles.select} value={ucFilters.taskStatus} onChange={e => setUcFilters(p=>({...p,taskStatus:e.target.value}))}><option>All</option></select></div>
                    <div className={styles.field}><label className={styles.fieldLabel}>Request</label><select className={styles.select} value={ucFilters.request} onChange={e => setUcFilters(p=>({...p,request:e.target.value}))}><option>All</option></select></div>
                    <div className={styles.field}><label className={styles.fieldLabel}>From</label><input type="date" className={styles.dateInput} value={ucFilters.from} onChange={e => setUcFilters(p=>({...p,from:e.target.value}))} /></div>
                    <div className={styles.field}><label className={styles.fieldLabel}>To</label><input type="date" className={styles.dateInput} value={ucFilters.to} onChange={e => setUcFilters(p=>({...p,to:e.target.value}))} /></div>
                  </div>
                  <div className={styles.filtersFooter}><button className={styles.resetBtn} onClick={resetUcFilters}><MdOutlineRefresh style={{fontSize:"1rem"}} /> Reset</button></div>
                  <div className={styles.empty}>
                    <img src="/empty-tasks.svg" alt="" className={styles.emptyImg} onError={e=>{e.target.style.display="none";}} />
                    <p className={styles.emptyTitle}>No tasks assigned</p>
                    <p className={styles.emptySub}>Assigned tasks will appear here.</p>
                  </div>
                </div>
              </>)}
              {activeId==="Schedule Optima" && <div className={styles.cardBody}><ScheduleOptima userLoginId={userLoginId?.userId} onCheckExtraTask={()=>{}} onShowOpenRequest={checkExtraTask} /></div>}
              {activeId==="Assign Task"      && <div className={styles.cardBody}><CreateTaskForm /></div>}
              {activeId==="Assign Work"      && <div className={styles.cardBody}><AssignWork taskList={taskList} setTaskList={setTaskList} /></div>}
              {activeId==="Import" && (
                <div className={styles.cardBody}>
                  <div className={styles.importSection}>
                    <div className={styles.importHeader}><h4>Import Excel Sheet (.csv / .xlsx only)</h4><span style={{color:"var(--erp-muted)",fontSize:"var(--erp-label)"}}>Sample file</span><MdOutlineFileDownload className={styles.downloadIcon} onClick={handleSampleFile} /></div>
                    <div className={styles.importRow}><input type="file" accept=".xlsx,.csv" ref={fileRef} onChange={e=>setSelectRawFile(e.target.files[0])} /><button className={styles.importBtn} disabled={importButtonRawDB} onClick={()=>{handleImportFile();setImportButtonRawDB(true);}}>Import</button></div>
                    {isUploading && <div className={styles.progressWrap}><div className={styles.progressBar} style={{width:`${uploadProgress}%`}} /><span className={styles.progressLabel}>{statusMessage}</span></div>}
                    {portalMsg && <MessagePortal message1={portalMsg} message2={portalMsg2} onClose={()=>{setPortalMsg("");setImportButtonRawDB(false);}} type={portalType} />}
                  </div>
                </div>
              )}
              {activeId==="Remainder"      && <div className={styles.cardBody}><Remainder remainder={remainder} setRemainder={setRemainder} refreshRemainder={fetchRemainder} /></div>}
              {activeId==="quickTeritory"  && <div className={styles.cardBody}><QuickTeritoryFlash isOpen={activeId} onClose={()=>setActiveId(null)} /></div>}
              {!activeId && <div className={styles.cardBody}><div className={styles.empty}><p className={styles.emptyTitle}>Select an action</p><p className={styles.emptySub}>Choose from Quick Actions or Data Controls.</p></div></div>}
            </div>
          </div>

          {/* Zone 4 — Data Controls */}
          <aside className={`${styles.dataPanel} ${rightOpen ? styles.isOpen : ""}`}>
            <p className={styles.panelHeading}>Data Controls</p>
            <div className={styles.panelBody}>
              <div className={styles.dcSelectWrap}><select defaultValue="All Data">{DATA_FILTER_OPTIONS.map(o => <option key={o}>{o}</option>)}</select></div>
              {DATA_CONTROLS.map(({ id,label,Icon,danger }) => (
                <button key={id}
                  className={`${styles.dcBtn} ${activeId===id ? styles.dcBtnActive : ""} ${danger&&activeId!==id ? styles.dcBtnDanger : ""}`}
                  onClick={() => handleDC(id)}>
                  <span className={styles.dcIconBox}><Icon /></span>
                  {label}
                </button>
              ))}
            </div>
          </aside>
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

export default AdminDashboard;
