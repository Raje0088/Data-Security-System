import {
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
  MdOutlinePersonSearch,
  MdOutlineHome,
  MdOutlineAutoGraph,
  MdOutlineSettings,
  MdOutlinePeople,
  MdOutlineStorefront,
  MdOutlinePersonAdd,
  MdOutlineBarChart,
  MdOutlineInsights,
} from "react-icons/md";
import { RBAC_MODULES } from "../utils/rbac";

export const NAV_ITEMS = [
  {
    id: "home",
    label: "Home",
    Icon: MdOutlineHome,
    to: "/dashboard",
    moduleKey: RBAC_MODULES.HOME,
  },
  {
    id: "reports",
    label: "Reports",
    Icon: MdOutlineAutoGraph,
    to: "/report",
    moduleKey: RBAC_MODULES.REPORTS,
  },
  {
    id: "analytics",
    label: "Analytics",
    Icon: MdOutlineInsights,
    to: "/analytics",
    moduleKey: RBAC_MODULES.ANALYTICS,
  },
  {
    id: "progress",
    label: "User Progress",
    Icon: MdOutlineBarChart,
    to: "/progress",
    moduleKey: RBAC_MODULES.USER_PROGRESS,
  },
  {
    id: "settings",
    label: "Settings",
    Icon: MdOutlineSettings,
    to: "/setting",
    moduleKey: RBAC_MODULES.SETTINGS,
  },
  {
    id: "clients",
    label: "Clients",
    Icon: MdOutlineStorefront,
    to: "/client-page",
    moduleKey: RBAC_MODULES.CLIENTS,
  },
  {
    id: "users",
    label: "Users",
    Icon: MdOutlinePeople,
    to: "/userpage",
    moduleKey: RBAC_MODULES.USERS,
  },
  {
    id: "register",
    label: "Create User",
    Icon: MdOutlinePersonAdd,
    to: "/register",
    moduleKey: RBAC_MODULES.CREATE_USER,
  },
  {
    id: "search",
    label: "Client Directory",
    Icon: MdOutlineSearch,
    to: "/search-client",
    moduleKey: RBAC_MODULES.CLIENT_DIRECTORY,
  },
];

export const QUICK_ACTIONS = [
  {
    id: "Import",
    label: "Import",
    Icon: MdOutlineUploadFile,
    moduleKey: RBAC_MODULES.IMPORT,
  },
  {
    id: "Schedule Optima",
    label: "Schedule Optima",
    Icon: MdOutlineSchedule,
    moduleKey: RBAC_MODULES.SCHEDULE_OPTIMA,
  },
  {
    id: "Assign Task",
    label: "Assign Task",
    Icon: MdOutlineAssignment,
    moduleKey: RBAC_MODULES.ASSIGN_TASK,
  },
  {
    id: "Assign Work",
    label: "My Work",
    Icon: MdOutlineTask,
    moduleKey: RBAC_MODULES.MY_WORK,
  },
  {
    id: "MasterData",
    label: "Master Data",
    Icon: MdOutlineStorage,
    moduleKey: RBAC_MODULES.MASTER_DATA,
  },
  {
    id: "Remainder",
    label: "Reminder",
    Icon: MdOutlineNotificationsNone,
    hasBadge: true,
    moduleKey: RBAC_MODULES.REMINDER,
  },
  {
    id: "quickTeritory",
    label: "Quick Overview",
    Icon: MdOutlineAutoGraph,
    moduleKey: RBAC_MODULES.QUICK_OVERVIEW,
  },
  {
    id: "Backup",
    label: "Backup",
    Icon: MdOutlineBackup,
    moduleKey: RBAC_MODULES.BACKUP,
  },
];

export const DATA_CONTROLS = [
  { id: "Search", label: "Search", Icon: MdOutlineSearch },
  {
    id: "Delete",
    label: "Delete",
    Icon: MdOutlineDeleteOutline,
    danger: true,
    moduleKey: RBAC_MODULES.DELETE_CONTROL,
  },
  {
    id: "UserConfiguration",
    label: "User Configuration",
    Icon: MdOutlinePersonSearch,
    moduleKey: RBAC_MODULES.USER_CONFIGURATION,
  },
  { id: "Calendar", label: "Calendar", Icon: MdOutlineCalendarMonth },
  {
    id: "Upload",
    label: "Upload",
    Icon: MdOutlineCloudUpload,
    moduleKey: RBAC_MODULES.UPLOAD_CONTROL,
  },
  {
    id: "Download",
    label: "Download",
    Icon: MdOutlineCloudDownload,
    moduleKey: RBAC_MODULES.DOWNLOAD_CONTROL,
  },
  { id: "Print", label: "Print", Icon: MdOutlinePrint },
  { id: "Save", label: "Save", Icon: MdOutlineSave },
  { id: "Update", label: "Update", Icon: MdOutlineUpdate },
  {
    id: "View Excel",
    label: "View Excel",
    Icon: MdOutlineTableChart,
    moduleKey: RBAC_MODULES.VIEW_EXCEL,
  },
];

export const TITLE_MAP = {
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

export const ID_TO_ROUTE = {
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

export const ROUTE_TO_ID = Object.fromEntries(
  Object.entries(ID_TO_ROUTE).map(([id, route]) => [route, id])
);

export const ACTION_ID_TO_MODULE = Object.fromEntries(
  [...QUICK_ACTIONS, ...DATA_CONTROLS]
    .filter((item) => item.moduleKey)
    .map((item) => [item.id, item.moduleKey])
);
