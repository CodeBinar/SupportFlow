const express = require("express");
const router = express.Router();
const userController = require("../controllers/user.controller");
const { protect, authorizeRoles } = require("../middleware/auth.middleware");

router.get("/agents", protect, authorizeRoles("agent", "admin"), userController.getAgents);
router.get("/", protect, authorizeRoles("admin"), userController.getUsers);
router.patch("/:id/role", protect, authorizeRoles("admin"), userController.updateUserRole);

module.exports = router;