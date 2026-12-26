const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware.js");
const { requireRoles, requireModuleAccess } = require("../middleware/rbacMiddleware.js");
const { ROLES } = require("../config/constants.js");
const { RBAC_MODULES } = require("../config/rbac.js");
const {
  getSuperAdminAllProduct,
  divisionField,
  updateAssignProductField,
  deleteAssignProductField,
  deleteDivisionField,
  getAssignProductField,
  roleNameField,
  updateDivisionField,
  getDivisionField,
  assignProductField,
  getRoleNameField,
  updateRoleNameField,
  deleteRoleNameField,
} = require("../controllers/settingController.js");

router.use(authMiddleware);

const requireSettingsWrite = requireModuleAccess(RBAC_MODULES.SETTINGS);
const requireUserLookupRead = requireModuleAccess(RBAC_MODULES.CREATE_USER);

router.post("/rolename", requireSettingsWrite, roleNameField);
router.get("/rolename-data", requireUserLookupRead, getRoleNameField);
router.put("/update-rolename/:id", requireSettingsWrite, updateRoleNameField);
router.delete("/delete-rolename/:id", requireSettingsWrite, deleteRoleNameField);

router.post("/division", requireSettingsWrite, divisionField);
router.get("/division-data", requireUserLookupRead, getDivisionField);
router.put("/update-division/:id", requireSettingsWrite, updateDivisionField);
router.delete("/delete-division/:id", requireSettingsWrite, deleteDivisionField);

router.post("/assignproduct", requireSettingsWrite, assignProductField);
router.get("/assignproduct-data/:id", requireUserLookupRead, getAssignProductField);
router.put("/update-assign-product/:id", requireSettingsWrite, updateAssignProductField);
router.delete("/delete-assign-product/:id", requireSettingsWrite, deleteAssignProductField);
router.get("/get-superadmin-product", requireRoles(ROLES.SUPERADMIN), getSuperAdminAllProduct);

module.exports = router;