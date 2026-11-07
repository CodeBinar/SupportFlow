const express = require("express");
const router = express.Router();
const ticketController = require("../controllers/ticket.controller");
const { protect } = require("../middleware/auth.middleware");

router.post("/", protect, ticketController.createTicket);
router.get("/", protect, ticketController.getTickets);

module.exports = router;