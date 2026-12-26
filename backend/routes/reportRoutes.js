const {
  generateReport,
  dataReport,
  progressReport,
  paymentReport,
} = require("../controllers/reportController");
const { authMiddleware } = require("../middleware/authMiddleware");
const { requireModuleAccess } = require("../middleware/rbacMiddleware");
const { RBAC_MODULES } = require("../config/rbac");
const express = require("express");
const router = express.Router();

router.use(authMiddleware, requireModuleAccess(RBAC_MODULES.REPORTS));

router.get("/data", generateReport);
router.get("/progress", progressReport);
router.get("/payment", paymentReport);
router.get("/download-pdf", dataReport);

module.exports = router;