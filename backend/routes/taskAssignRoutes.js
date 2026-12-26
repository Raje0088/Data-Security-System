const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware");
const { requireModuleAccess } = require("../middleware/rbacMiddleware");
const { RBAC_MODULES } = require("../config/rbac");

const {
  assignClient,
  removeAssignArea,
  assignTaskAcceptRejectRequest,
  removeAssignExcelSheet,
  getAssignTaskUserConfiguration,
  getExcelDumpClientIdAssignTask,
  getUserAssignTask,
  cancelAssignTaskBySA,
  deleteAssignTaskBySA,
} = require("../controllers/TaskAssignControllers");

router.use(authMiddleware);

// Superadmin-only task assignment & user configuration routes
router.post("/task-assign", requireModuleAccess(RBAC_MODULES.ASSIGN_TASK), assignClient);
router.get(
  "/get-assign-task-cancel/:id",
  requireModuleAccess(RBAC_MODULES.USER_CONFIGURATION),
  cancelAssignTaskBySA
);
router.delete(
  "/delete-assign-task/:id",
  requireModuleAccess(RBAC_MODULES.USER_CONFIGURATION),
  deleteAssignTaskBySA
);
router.get(
  "/get-task-userconfig",
  requireModuleAccess(RBAC_MODULES.USER_CONFIGURATION),
  getAssignTaskUserConfiguration
);
router.get(
  "/get-excelid",
  requireModuleAccess(RBAC_MODULES.USER_CONFIGURATION),
  getExcelDumpClientIdAssignTask
);
router.put(
  "/remove-assignarea/:id",
  requireModuleAccess(RBAC_MODULES.USER_CONFIGURATION),
  removeAssignArea
);
router.put(
  "/remove-assignexcel",
  requireModuleAccess(RBAC_MODULES.USER_CONFIGURATION),
  removeAssignExcelSheet
);

// Allowed for authenticated users ("My Work" & task notifications)
router.get("/get-assign-task/:id", getUserAssignTask);
router.get("/task-request", assignTaskAcceptRejectRequest);

module.exports = router;

