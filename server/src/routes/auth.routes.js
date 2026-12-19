const { loginLimiter } = require("../middleware/rateLimit.middleware");
const express = require("express");
const router = express.Router();
const authController = require("../controllers/auth.controller");
const { protect, authorizeRoles } = require("../middleware/auth.middleware");

router.post("/register", authController.registerUser);
router.post("/login", loginLimiter, authController.loginUser);

// test routes
router.get("/me", protect, (req, res) => {
  res.json({ message: "You are logged in", user: req.user });
});

router.get("/staff-only", protect, authorizeRoles("agent", "admin"), (req, res) => {
  res.json({ message: "Welcome, staff member" });
});

module.exports = router;