const express = require("express");
const router = express.Router();
const {
    requireCreateOrUpdateUserPermission,
    requireDeactivateUserPermission,
    createUser,
    updateUser,
    getAllUser,
    searchUserById,
    filterUserBySearch,
    userIdExist,
    deleteUser,
    getUserHistory,
} = require("../controllers/userController.js");
const {
    saveUserForm,
    searchUserTaskFormId,
    getUserAssignFormHistory,
} = require("../controllers/userTaskController.js");
const { authMiddleware } = require("../middleware/authMiddleware.js");

// Require valid JWT for all user routes
router.use(authMiddleware);

// User management routes (existing URL paths preserved)
router.post("/createUser", requireCreateOrUpdateUserPermission, createUser);
router.put("/updateUser/:id", requireCreateOrUpdateUserPermission, updateUser);
router.get("/search-all-user", getAllUser);
router.get("/search-by-user/:id", searchUserById);
router.get("/filter-user", filterUserBySearch);
router.get("/checked-userId", userIdExist);
// Soft delete / deactivate only
router.delete("/delete-user/:id", requireDeactivateUserPermission, deleteUser);
router.get("/user-history/:id", getUserHistory);

// ============== USER FORM ROUTES (untouched) ======================
router.post("/user-task-form", saveUserForm);
router.get("/get-userForm/:id", searchUserTaskFormId);
router.get("/get-userForm-history/:id", getUserAssignFormHistory);

module.exports = router;
