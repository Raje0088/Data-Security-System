const express = require("express");
const router = express.Router();
const { authMiddleware } = require("../middleware/authMiddleware");
const authController = require("../controllers/auth.controller");

// Existing URL paths preserved: /auth/login, /auth/logout, /auth/refresh, /auth/decode
router.post("/login", authController.login);
router.post("/logout", authController.logout);
router.post("/refresh", authController.refresh);
router.get("/decode", authMiddleware, authController.decode);

module.exports = router;
