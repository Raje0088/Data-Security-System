import styles from "./ExecutiveDashboard.module.css";
import React, { useState, useEffect, useContext } from "react";
import { useNavigate, Link } from "react-router-dom";
import axios from "axios";
import {
  MdOutlineSchedule, MdOutlineTask, MdOutlineStorage, MdOutlineBarChart,
  MdOutlineNotificationsNone, MdOutlineSearch, MdOutlineDeleteOutline,
  MdOutlineCalendarMonth, MdOutlineCloudUpload, MdOutlineCloudDownload,
  MdOutlinePrint, MdOutlineSave, MdOutlineUpdate, MdOutlineClose,
  MdOutlineRefresh, MdOutlineOpenInFull, MdOutlineHome, MdOutlineAutoGraph,
  MdOutlineSettings, MdOutlineDescription, MdOutlinePeople,
  MdOutlineLightMode, MdOutlineDarkMode,
  MdKeyboardDoubleArrowLeft, MdKeyboardDoubleArrowRight,
} from "react-icons/md";
import { RiLogoutCircleRLine } from "react-icons/ri";
import { AuthContext } from "../../../context-api/AuthContext";
import { RequestModalContext } from "../../../context-api/GlobalModalContext";
import { base_url } from "../../../config/config";
import socket from "../../../socketio/socket";
import AssignWork from "../../AssignWork";
import ScheduleOptima from "../DashboardComponent/ScheduleOptima";
import Remainder from "../../../Pages/Remainder";
import QuickTeritoryFlash from "../../QuickTeritoryFlash";
import NotificationSlider from "../DashboardComponent/NotificationSlider";
import { useNotificationSlider } from "../DashboardComponent/useNotificationSlider";

const NAV_ITEMS = [
  { id:"home",      label:"Home",      Icon:MdOutlineHome,        to:"/user-dashboard" },
  { id:"reports",   label:"Reports",   Icon:MdOutlineAutoGraph,   to:"/report" },
  { id:"settings",  label:"Settings",  Icon:MdOutlineSettings,    to:null },
  { id:"documents", label:"Documents", Icon:MdOutlineDescription, to:null },
  { id:"users",     label:"Users",     Icon:MdOutlinePeople,      to:null },
  { id:"search",    label:"Search",    Icon:MdOutlineSearch,      to:"/search-client" },
  { id:"refresh",   label:"Refresh",   Icon:MdOutlineRefresh,     to:null },
];
const QUICK_ACTIONS = [
  { id:"Schedule Optima", label:"Schedule Optima", Icon:MdOutlineSchedule },
  { id:"Assign Work",     label:"Assign Work",     Icon:MdOutlineTask },
  { id:"MasterData",      label:"Master Data",     Icon:MdOutlineStorage },
  { id:"Report",          label:"Report",          Icon:MdOutlineBarChart },
  { id:"Remainder",       label:"Reminder",        Icon:MdOutlineNotificationsNone, hasBadge:true },
  { id:"quickTeritory",   label:"Quick Overview",  Icon:MdOutlineAutoGraph },
];
const DATA_CONTROLS = [
  { id:"Search",   label:"Search",   Icon:MdOutlineSearch },
  { id:"Delete",   label:"Delete",   Icon:MdOutlineDeleteOutline, danger:true },
  { id:"Calendar", label:"Calendar", Icon:MdOutlineCalendarMonth },
  { id:"Upload",   label:"Upload",   Icon:MdOutlineCloudUpload },
  { id:"Download", label:"Download", Icon:MdOutlineCloudDownload },
  { id:"Print",    label:"Print",    Icon:MdOutlinePrint },
  { id:"Save",     label:"Save",     Icon:MdOutlineSave },
  { id:"Update",   label:"Update",   Icon:MdOutlineUpdate },
];
const DATA_FILTER_OPTIONS = ["All Data","Follow-up","Demo","Hot","Payment Due","Product","Won Or Client","Near To Close","Defaulter","Installation/Hosting"];

const ExecutiveDashboard = () => {
  const navigate = useNavigate();
  const { userLoginId, setUserLoginId } = useContext(AuthContext);
  const { handleOpenModal } = useContext(RequestModalContext);

  const [navExpanded,  setNavExpanded]  = useState(false);
  const [leftOpen,     setLeftOpen]     = useState(false);
  const [rightOpen,    setRightOpen]    = useState(false);
  const [darkMode,     setDarkMode]     = useState(false);
  const [activeId,     setActiveId]     = useState("quickTeritory");
  const [activeNavId,  setActiveNavId]  = useState("home");
  const [taskList,         setTaskList]         = useState([]);
  const [assigntaskNotify, setAssignTaskNotify] = useState(0);
  const [extraTask,        setExtraTask]        = useState([]);
  const [checkExtraTask,   setCheckExtraTask]   = useState(false);
  const [showExtraTask,    setShowExtraTask]    = useState(true);
  const [remainder,            setRemainder]            = useState([]);
  const [remainderTotalCount,  setRemainderTotalCount]  = useState(0);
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
    const fetchTask = async () => { try { const r=await axios.get(`${base_url}/task/get-assign-task/${userLoginId?.userId}`); const data=r.data?.result; setTaskList(data); setAssignTaskNotify(data?.length); } catch {} };
    fetchTask();
  }, [socket]);

  useEffect(() => {
    if (!userLoginId) return;
    const fetchExtraTask = async () => { try { const r=await axios.get(`${base_url}/users/searchuser-task-form/${userLoginId?.userId}`); if(r.data.result){setExtraTask(r.data.result);setCheckExtraTask(true);} } catch {} };
    fetchExtraTask();
  }, [userLoginId]);

  const fetchRemainder = async () => { try { const r=await axios.get(`${base_url}/remainders/remainder`,{params:{userId:userLoginId?.userId,roleType:userLoginId?.roleType}}); setRemainder(r.data.result); setRemainderTotalCount(r.data.result.length); } catch {} };
  useEffect(() => { if (userLoginId) fetchRemainder(); }, [userLoginId]);

  const handleQA = (id) => { if(id==="Report"){navigate("/report");return;} setActiveId(id); setLeftOpen(false); };
  const handleDC = (id) => { if(id==="Search"){navigate("/search-client");return;} setActiveId(id); setRightOpen(false); };
  const handleLogout = async () => { try { await axios.post(`${base_url}/auth/logout`,{userLoginId},{withCredentials:true,headers:{"Content-Type":"application/json"}}); setUserLoginId(null); } catch {} navigate("/login"); };

  const TITLE_MAP = { "Schedule Optima":"Schedule Optima","Assign Work":"Assign Work",MasterData:"Master Data",Report:"Report",Remainder:"Reminder",quickTeritory:"Quick Overview" };
  const contentTitle = TITLE_MAP[activeId] ?? (activeId||"Dashboard");
  const ContentIcon  = QUICK_ACTIONS.find(x=>x.id===activeId)?.Icon ?? MdOutlineAutoGraph;
  const initials = userLoginId?.userName ? userLoginId.userName.split(" ").map(w=>w[0]).slice(0,2).join("").toUpperCase() : "EX";

  return (
    <div className={styles.shell}>
      {/* Nav sidebar — full height */}
      <nav className={`${styles.nav} ${navExpanded ? styles.navExpanded : styles.navCollapsed}`}>
        <div className={styles.navToggleRow}>
          {navExpanded && <span className={styles.navMenuLabel}>Menu</span>}
          <button className={styles.navToggleBtn} onClick={() => setNavExpanded(p=>!p)} title={navExpanded?"Collapse":"Expand"}>
            {navExpanded ? <MdKeyboardDoubleArrowLeft /> : <MdKeyboardDoubleArrowRight />}
          </button>
        </div>
        {NAV_ITEMS.map(({ id,label,Icon,to }) =>
          to ? (
            <Link key={id} to={to} className={`${styles.navItem} ${activeNavId===id?styles.navItemActive:""}`} onClick={()=>setActiveNavId(id)} title={label}>
              <span className={styles.navItemIcon}><Icon /></span>{navExpanded && <span className={styles.navItemLabel}>{label}</span>}
            </Link>
          ) : (
            <button key={id} className={`${styles.navItem} ${activeNavId===id?styles.navItemActive:""}`} onClick={()=>setActiveNavId(id)} title={label}>
              <span className={styles.navItemIcon}><Icon /></span>{navExpanded && <span className={styles.navItemLabel}>{label}</span>}
            </button>
          )
        )}
        <div className={styles.navSpacer} />
        <button className={styles.navItem} onClick={handleLogout} title="Logout">
          <span className={styles.navItemIcon}><RiLogoutCircleRLine style={{color:"#e63946"}} /></span>
          {navExpanded && <span className={styles.navItemLabel} style={{color:"#e63946"}}>Logout</span>}
        </button>
      </nav>

      {/* Right column */}
      <div className={styles.rightCol}>
        <header className={styles.topbar}>
          <span className={styles.topbarTitle}>Dashboard for {userLoginId?.userName}</span>
          <button className={styles.themePill} onClick={() => setDarkMode(p=>!p)} title="Toggle theme">
            <MdOutlineLightMode style={{fontSize:"1rem"}} />
            <span className={styles.themePillTrack}><span className={styles.themePillThumb} style={{left:darkMode?"calc(100% - .95rem)":".15rem"}} /></span>
            <MdOutlineDarkMode style={{fontSize:"1rem"}} />
          </button>
          <button
            className={styles.bellBtn}
            aria-label="Notifications"
            onClick={openSlider}
            title="Notifications"
          >
            <MdOutlineNotificationsNone style={{fontSize:"1.2rem"}} />
            {(remainderTotalCount > 0 || unreadCount > 0) && <span className={styles.bellDot} />}
          </button>
          <span className={styles.avatar}>{initials}</span>
        </header>

        <div className={styles.bodyRow}>
          <aside className={`${styles.quickPanel} ${leftOpen?styles.isOpen:""}`}>
            <p className={styles.panelHeading}>Quick Actions</p>
            <div className={styles.panelBody}>
              {QUICK_ACTIONS.map(({ id,label,Icon,hasBadge }) => (
                <button key={id} className={`${styles.qaBtn} ${activeId===id?styles.qaBtnActive:""}`} onClick={()=>handleQA(id)}>
                  <span className={styles.qaIconBox}><Icon /></span>{label}
                  {hasBadge && remainderTotalCount>0 && <span className={styles.qaBadge}>{remainderTotalCount}</span>}
                </button>
              ))}
            </div>
          </aside>

          <div className={styles.center}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <span className={styles.cardTitle}><span className={styles.cardTitleIcon}><ContentIcon /></span>{contentTitle}</span>
                <div className={styles.cardActions}>
                  <button className={styles.cardActionBtn} title="Expand"><MdOutlineOpenInFull style={{fontSize:".875rem"}} /></button>
                  <button className={styles.cardActionBtn} title="Close" onClick={()=>setActiveId(null)}><MdOutlineClose style={{fontSize:".875rem"}} /></button>
                </div>
              </div>
              {activeId==="quickTeritory" && <div className={styles.cardBody}><QuickTeritoryFlash isOpen={activeId} onClose={()=>setActiveId(null)} /></div>}
              {activeId==="Schedule Optima" && <div className={styles.cardBody}><ScheduleOptima userLoginId={userLoginId?.userId} onCheckExtraTask={()=>setShowExtraTask(true)} onShowOpenRequest={checkExtraTask} /></div>}
              {activeId==="Assign Work" && <div className={styles.cardBody}><AssignWork taskList={taskList} setTaskList={setTaskList} /></div>}
              {activeId==="Remainder" && <div className={styles.cardBody}><Remainder remainder={remainder} setRemainder={setRemainder} refreshRemainder={fetchRemainder} /></div>}
              {!activeId && <div className={styles.cardBody}><div className={styles.empty}><p className={styles.emptyTitle}>Select an action</p><p className={styles.emptySub}>Choose from Quick Actions or Data Controls.</p></div></div>}
            </div>
          </div>

          <aside className={`${styles.dataPanel} ${rightOpen?styles.isOpen:""}`}>
            <p className={styles.panelHeading}>Data Controls</p>
            <div className={styles.panelBody}>
              <div className={styles.dcSelectWrap}><select defaultValue="All Data">{DATA_FILTER_OPTIONS.map(o=><option key={o}>{o}</option>)}</select></div>
              {DATA_CONTROLS.map(({ id,label,Icon,danger }) => (
                <button key={id} className={`${styles.dcBtn} ${activeId===id?styles.dcBtnActive:""} ${danger&&activeId!==id?styles.dcBtnDanger:""}`} onClick={()=>handleDC(id)}>
                  <span className={styles.dcIconBox}><Icon /></span>{label}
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
export default ExecutiveDashboard;
