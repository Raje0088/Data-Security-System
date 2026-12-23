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
                <SidebarLayout>
                  <ClientPage />
                </SidebarLayout>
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
                <Protected>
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
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/setting"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/analytics"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/userpage"
              element={
                <SidebarLayout>
                  <UserPage />
                </SidebarLayout>
              }
            />
            <Route path="/add" element={<Addplus />} />
            <Route path="/login" element={<Login />} />
            <Route
              path="/progress"
              element={
                <Protected>
                  <Dashboard />
                </Protected>
              }
            />
            <Route
              path="/search-client"
              element={
                <SidebarLayout>
                  <SearchClient />
                </SidebarLayout>
              }
            />
            <Route
              path="/view-excel"
              element={
                <SidebarLayout>
                  <ViewExcel />
                </SidebarLayout>
              }
            />
            <Route
              path="/backup"
              element={
                <SidebarLayout>
                  <Backup />
                </SidebarLayout>
              }
            />
            <Route
              path="/receipt"
              element={
                <SidebarLayout>
                  <Receipt />
                </SidebarLayout>
              }
            />
            <Route
              path="/report"
              element={
                <Protected>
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
