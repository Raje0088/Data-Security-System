import "./mobile.css";
import "./App.css";
import { Route, BrowserRouter, Routes, Navigate } from "react-router-dom";
import ClientPage from "./components/ClientPage/ClientPage.jsx";
import Addplus from "./components/ClientPage/AddField.jsx";
import UserPage from "./components/UserPage/UserPage.jsx";
import Dashboard from "./components/Dashboard/Dashboard.jsx";
import Login from "./Pages/Login.jsx";
import SearchClient from "./Pages/SearchClient.jsx";
import SidebarLayout from "./Pages/SidebarLayout.jsx";
import ViewExcel from "./Pages/ViewExcel.jsx";
import Backup from "./Pages/Backup.jsx";
import Receipt from "./Pages/Receipt.jsx";
import AuthProvider from "./context-api/AuthContext.jsx";
import Protected from "./Pages/Protected.jsx";
import RequestModal from "./UI/RequestModal.jsx";
import GlobalModalProvider from "./context-api/GlobalModalContext.jsx";
import SocketListner from "./components/SocketListner.jsx";
import ReminderToast from "./UI/ReminderToast.jsx";
import { RBAC_MODULES } from "./utils/rbac.js";
// import 'bootstrap/dist/css/bootstrap.min.css';

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <GlobalModalProvider>
          <SocketListner />
          <ReminderToast />
          <Routes>
            <Route
              path="/client-page"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.CLIENTS}
                  moduleLabel="Clients"
                >
                  <SidebarLayout>
                    <ClientPage />
                  </SidebarLayout>
                </Protected>
              }
            />
            <Route
              path="/user-dashboard"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/admin-dashboard"
              element={<Navigate to="/dashboard" replace />}
            />
            <Route
              path="/"
              element={
                <Protected>
                  <Navigate to="/dashboard" replace />
                </Protected>
              }
            />
            <Route
              path="/dashboard"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.HOME}
                  moduleLabel="Dashboard"
                >
                  <Dashboard />
                </Protected>
              }
            >
              <Route index element={null} />
              <Route path="user-configuration" element={null} />
              <Route path="import" element={null} />
              <Route path="schedule-optima" element={null} />
              <Route path="assign-task" element={null} />
              <Route path="my-work" element={null} />
              <Route path="master-data" element={null} />
              <Route path="reminder" element={null} />
              <Route path="quick-overview" element={null} />
              <Route path="backup" element={null} />
              <Route path="view-excel" element={null} />
            </Route>
            <Route
              path="/register"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.CREATE_USER}
                  moduleLabel="Create User"
                >
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/setting"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.SETTINGS}
                  moduleLabel="Settings"
                >
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/analytics"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.ANALYTICS}
                  moduleLabel="Analytics"
                >
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/userpage"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.USERS}
                  moduleLabel="Users"
                >
                  <SidebarLayout>
                    <UserPage />
                  </SidebarLayout>
                </Protected>
              }
            />
            <Route path="/add" element={<Addplus />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/progress"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.USER_PROGRESS}
                  moduleLabel="User Progress"
                >
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/search-client"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.CLIENT_DIRECTORY}
                  moduleLabel="Client Directory"
                >
                  <SidebarLayout>
                    <SearchClient />
                  </SidebarLayout>
                </Protected>
              }
            />
            <Route
              path="/view-excel"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.VIEW_EXCEL}
                  moduleLabel="View Excel"
                >
                  <SidebarLayout>
                    <ViewExcel />
                  </SidebarLayout>
                </Protected>
              }
            />
            <Route
              path="/backup"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.BACKUP}
                  moduleLabel="Backup"
                >
                  <SidebarLayout>
                    <Backup />
                  </SidebarLayout>
                </Protected>
              }
            />
            <Route
              path="/receipt"
              element={
                <Protected>
                  <SidebarLayout>
                    <Receipt />
                  </SidebarLayout>
                </Protected>
              }
            />
            <Route
              path="/report"
              element={
                <Protected
                  requiredModule={RBAC_MODULES.REPORTS}
                  moduleLabel="Reports"
                >
                  <Dashboard />
                </Protected>
              }
            />
            {/* <Route path="/m" element={<RequestModal />} /> */}
          </Routes>
          <RequestModal />
        </GlobalModalProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
