const mongoose = require("mongoose");
const Ticket = require("../models/ticket.model");
const Comment = require("../models/comment.model");

// helper: finds the ticket and checks that this user is allowed to use it
// if something is wrong it sends the error response and returns null
async function findAccessibleTicket(req, res) {
  const { id } = req.params;

  if (!mongoose.isValidObjectId(id)) {
    res.status(400).json({ message: "Invalid ticket id" });
    return null;
  }

  const ticket = await Ticket.findById(id);
  if (!ticket) {
    res.status(404).json({ message: "Ticket not found" });
    return null;
  }

  // a customer can only use their own tickets
  if (req.user.role === "customer" && ticket.createdBy.toString() !== req.user.id) {
    res.status(403).json({ message: "You do not have permission" });
    return null;
  }

  return ticket;
}

async function addComment(req, res) {
  try {
    const ticket = await findAccessibleTicket(req, res);
    if (!ticket) return; // the helper already sent the error

    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const comment = await Comment.create({
      ticket: ticket._id,
      sender: req.user.id, // from the token, never from the body
      message,
    });

   

        await comment.populate("sender", "name role");

    // NEW: push the comment to everyone in this ticket's room
    const io = req.app.get("io");
    io.to(`ticket:${ticket._id}`).emit("newComment", comment.toJSON());

    res.status(201).json({ message: "Comment added", comment });

    res.status(201).json({ message: "Comment added", comment });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

async function getComments(req, res) {
  try {
    const ticket = await findAccessibleTicket(req, res);
    if (!ticket) return;

    const comments = await Comment.find({ ticket: ticket._id })
      .populate("sender", "name role")
      .sort({ createdAt: 1 }); // oldest first, like a chat

    res.status(200).json({ count: comments.length, comments });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

module.exports = { addComment, getComments };