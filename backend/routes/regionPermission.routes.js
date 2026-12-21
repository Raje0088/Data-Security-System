const express = require("express");
const { authMiddleware } = require("../middleware/authMiddleware");
const controller = require("../controllers/regionPermission.controller");

const router = express.Router();

// All permission routes require a valid JWT
router.use(authMiddleware);

// Country hierarchy rule engine
router.get("/country-rules", controller.listCountryRules);
router.get("/country-rules/:country", controller.getCountryRule);
router.put("/country-rules", controller.requireSuperadmin, controller.saveCountryRule);

// Overlap warning & client/user region access checks
router.post("/check-overlap", controller.requireSuperadmin, controller.checkOverlap);
router.post("/check-access", controller.checkAccess);

// Region-wise product permission CRUD
router.get("/", controller.listPermissions);
router.post("/", controller.requireSuperadmin, controller.assignPermission);
router.post("/bulk", controller.requireSuperadmin, controller.bulkAssignPermissions);
router.patch("/:id", controller.requireSuperadmin, controller.updatePermission);
router.delete("/:id", controller.requireSuperadmin, controller.deletePermission);

module.exports = router;
