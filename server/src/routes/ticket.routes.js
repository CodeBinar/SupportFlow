const express = require("express");
const router = express.Router();
const ticketController = require("../controllers/ticket.controller");
const commentController = require("../controllers/comment.controller");
const aiController = require("../controllers/ai.controller");
const { protect, authorizeRoles } = require("../middleware/auth.middleware");
const { aiLimiter } = require("../middleware/rateLimit.middleware");

router.post("/", protect, ticketController.createTicket);
router.get("/", protect, ticketController.getTickets);
router.get("/:id", protect, ticketController.getTicketById);

// only agents and admins can update tickets
router.patch("/:id", protect, authorizeRoles("agent", "admin"), ticketController.updateTicket);

// comments on a ticket
router.post("/:id/comments", protect, commentController.addComment);
router.get("/:id/comments", protect, commentController.getComments);

// AI reply draft: staff only, and rate limited
router.post(
  "/:id/ai/suggest-reply",
  protect,
  authorizeRoles("agent", "admin"),
  aiLimiter,
  aiController.suggestReply
);

module.exports = router;