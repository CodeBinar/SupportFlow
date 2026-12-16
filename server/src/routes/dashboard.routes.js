const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboard.controller");
const { protect, authorizeRoles } = require("../middleware/auth.middleware");

router.get("/stats", protect, authorizeRoles("admin"), dashboardController.getStats);

module.exports = router;