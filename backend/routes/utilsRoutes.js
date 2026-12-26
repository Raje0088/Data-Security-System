const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware");
const { requireModuleAccess } = require("../middleware/rbacMiddleware");
const { RBAC_MODULES } = require("../config/rbac");
const { getGenerateUserId } = require("../utils/generateUserId");
const { excelDownloadController } = require("../utils/generateExcel");

router.post(
  "/send-user-id",
  authMiddleware,
  requireModuleAccess(RBAC_MODULES.CREATE_USER),
  getGenerateUserId
);
router.post("/excel-download", excelDownloadController);

module.exports = router;