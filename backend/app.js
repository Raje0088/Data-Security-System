const express = require("express");
const app = express();
const os = require("os");
const http = require("http");
const cors = require("cors");
const morgan = require("morgan");
const path = require("path");
const cookieParser = require("cookie-parser");

const { config, validateEnv } = require("./config");
const { REQUEST_LIMITS } = require("./config/constants.js");
const connectDB = require("./config/db.js");
const agenda = require("./jobs/reminderJobs.js");
const paths = require("./utils/assetPath.js");
const { connectRedis, isRedisEnabled } = require("./config/redis.js");
const { filterArea } = require("./utils/filterArea.js");
const { errorHandler } = require("./middleware/errorHandler.js");

const { autoAploadPincodeJsonData } = require("./ZDUMPING/pincodeController.js")
const createSuperAdmin = require("./controllers/seedController.js")
const userRoutes = require("./routes/userRoutes.js");
const settingRoutes = require("./routes/settingRoutes.js")
const pincodeRoutes = require("./routes/pincodeRoute.js")
const clientRoutes = require("./routes/clientRoutes.js");
const rawDataRoutes = require("./routes/rawDataRoutes.js")
const historyMaintainRoutes = require("./routes/historyMaintainRoutes.js")
const taskAssignRoutes = require("./routes/taskAssignRoutes.js")
const utilsRoutes = require("./routes/utilsRoutes.js")
const scheduleOptimaRoutes = require("./routes/scheduleOptimaRoutes.js")
const clientSubscriptionRoutes = require("./routes/clientSubscriptionRoutes.js")
const userPrgressSummaryRoutes = require("./routes/userProgressSummaryRoutes.js")
const viewExcelRoutes = require("./routes/viewExcelRoutes.js")
const LoginRoutes = require("./routes/LoginRoutes.js")
const autoBackupRoutes = require("./routes/autoBackupRoutes.js")
const remainderRoutes = require("./routes/remainderRoutes.js")
const paymentHistoryRoutes = require("./routes/PaymentHistoryRoutes.js")
const reportRoutes = require("./routes/reportRoutes.js")
const messageRoutes = require("./routes/messageRoutes.js")
const regionPermissionRoutes = require("./routes/regionPermission.routes.js")
const geographyRoutes = require("./routes/geography.routes.js")

const { initializeSocket } = require("./socketio/socketio.js")
const { startRemainder } = require("./controllers/remainderController.js")






validateEnv();
app.use(morgan("dev"));

app.use(cors({
  origin: config.corsOrigins,
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
}));

app.use(cookieParser());
app.use(express.json({ limit: REQUEST_LIMITS.BODY_SIZE }));
app.use(express.urlencoded({ limit: REQUEST_LIMITS.BODY_SIZE, extended: true }));
const server = http.createServer(app);


// Serve React build
// ✅ Serve frontend build (React dist)
// app.use(express.static(paths.dist));

// ✅ Serve external folders
app.use("/uploadExcel", express.static(paths.uploadExcel));
app.use("/sampleFile", express.static(paths.sampleFile));


app.use("/users", userRoutes)
app.use("/setting", settingRoutes)
app.use("/pincode", pincodeRoutes)
app.use("/clients", clientRoutes)
app.use("/raw-data", rawDataRoutes)
app.use("/history", historyMaintainRoutes)
app.use("/task", taskAssignRoutes)
app.use("/utils", utilsRoutes)
app.use("/schedule", scheduleOptimaRoutes)
app.use("/subscribe-user", clientSubscriptionRoutes)
app.use("/progress", userPrgressSummaryRoutes)
app.use("/view-excel", viewExcelRoutes)
app.use("/auth", LoginRoutes)
app.use("/backup", autoBackupRoutes)
app.use("/remainders", remainderRoutes)
app.use("/payment", paymentHistoryRoutes)
app.use("/report", reportRoutes)
app.use("/msg", messageRoutes)
app.use("/api/permissions", regionPermissionRoutes)
app.use("/api/geography", geographyRoutes)
// app.use(express.static('uploadExcel'))  

// Keep the SPA fallback after all API routes so API requests do not receive index.html.
app.use((req, res) => {
  res.sendFile(path.join(paths.dist, "index.html"));
});

// Centralized error handler must stay last (after routes and fallback).
app.use(errorHandler);

connectDB();
connectRedis().then(() => {
  if (isRedisEnabled) {
    filterArea();
  }
});

autoAploadPincodeJsonData();
createSuperAdmin(); // DEFAULT USER CREATED
const io = initializeSocket(server); // Initialize socket.io

const { setIO } = require("./socketio/socketInstance.js");
setIO(io);
startRemainder();

function getActiveLANIP() {
  const interfaces = os.networkInterfaces();

  // priority: Ethernet > Wi-Fi > others
  const priority = ["ethernet", "wi-fi", "wlan"];

  for (const p of priority) {
    for (const name of Object.keys(interfaces)) {
      if (name.toLowerCase().includes(p)) {
        for (const iface of interfaces[name]) {
          if (iface.family === "IPv4" && !iface.internal) {
            return iface.address;
          }
        }
      }
    }
  }

  // fallback: first IPv4 non-internal
  for (const name of Object.keys(interfaces)) {
    for (const iface of interfaces[name]) {
      if (iface.family === "IPv4" && !iface.internal) {
        return iface.address;
      }
    }
  }

  return "127.0.0.1"; // fallback
}

const localIP = getActiveLANIP();

const PORT = config.port;

server.listen(PORT, '0.0.0.0', function () {
  console.log(`server running on port ${PORT}`);
  console.log(`Access from LAN: http://${localIP}:${PORT}`);

  const startAgendaSafe = async () => {
    try {
      await agenda.start();
    } catch (err) {
      console.warn(
        "Agenda scheduler failed to start (reminders paused):",
        err?.message || err
      );
    }
  };

  if (agenda.isConnected) {
    startAgendaSafe();
  } else {
    agenda.once("ready", startAgendaSafe);
  }
});

async function graceful() {
  try {
    await agenda.stop();
  } catch (err) {
    console.warn("Agenda stop skipped:", err?.message || err);
  }
  process.exit(0);
}
process.on('SIGTERM', graceful)
process.on('SIGINT', graceful)