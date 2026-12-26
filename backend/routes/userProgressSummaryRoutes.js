const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const { requireModuleAccess } = require("../middleware/rbacMiddleware");
const { RBAC_MODULES } = require("../config/rbac");
const {
  getAdminAssignTaskUserProgress,
} = require("../controllers/userProgressSummaryController");

const router = express.Router();

router.use(authMiddleware, requireModuleAccess(RBAC_MODULES.USER_PROGRESS));
router.get("/get-admintask/:id", getAdminAssignTaskUserProgress);

module.exports = router;