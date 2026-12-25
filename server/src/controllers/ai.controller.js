const mongoose = require("mongoose");
const Ticket = require("../models/ticket.model");
const Comment = require("../models/comment.model");
const aiService = require("../services/ai.service");

async function suggestReply(req, res) {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid ticket id" });
    }

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    const comments = await Comment.find({ ticket: ticket._id })
      .populate("sender", "role")
      .sort({ createdAt: 1 });

    const reply = await aiService.suggestReply(ticket, comments);
    if (!reply) {
      return res.status(503).json({ message: "AI is not set up on the server" });
    }

    res.status(200).json({ reply });
  } catch (error) {
    console.error("AI suggest reply failed:", error.message);
    res.status(502).json({ message: "AI is not available right now. Please write the reply yourself." });
  }
}

module.exports = { suggestReply };