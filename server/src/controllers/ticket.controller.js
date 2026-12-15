const mongoose = require("mongoose");
const Ticket = require("../models/ticket.model");
const User = require("../models/user.model");

async function createTicket(req, res) {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    const ticket = await Ticket.create({
      title,
      description,
      category,
      priority,
      createdBy: req.user.id,
    });

    res.status(201).json({ message: "Ticket created", ticket });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

async function getTickets(req, res) {
  try {
    let filter = {};
    if (req.user.role === "customer") {
      filter = { createdBy: req.user.id };
    }

    const tickets = await Ticket.find(filter)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: tickets.length, tickets });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

// NEW: view one ticket
async function getTicketById(req, res) {
  try {
    const { id } = req.params;

    // stop early if the id is not a valid MongoDB id
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid ticket id" });
    }

    const ticket = await Ticket.findById(id)
      .populate("createdBy", "name email")
      .populate("assignedTo", "name email");

    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    // a customer can only open their own ticket
    if (req.user.role === "customer" && ticket.createdBy._id.toString() !== req.user.id) {
      return res.status(403).json({ message: "You do not have permission" });
    }

    res.status(200).json({ ticket });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

// NEW: agents and admins update status or assign the ticket
async function updateTicket(req, res) {
  try {
    const { id } = req.params;
    const { status, assignedTo } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid ticket id" });
    }

    if (!status && !assignedTo) {
      return res.status(400).json({ message: "Send a status or assignedTo to update" });
    }

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (status) {
      const allowedStatuses = ["open", "in_progress", "resolved"];
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      ticket.status = status;
    }

    if (assignedTo) {
      if (!mongoose.isValidObjectId(assignedTo)) {
        return res.status(400).json({ message: "Invalid user id" });
      }

      // the ticket can only be assigned to an agent or admin, never a customer
      const staffUser = await User.findById(assignedTo);
      if (!staffUser || staffUser.role === "customer") {
        return res.status(400).json({ message: "Ticket can only be assigned to an agent or admin" });
      }
      ticket.assignedTo = staffUser._id;
    }

    await ticket.save();

       

    // NEW: tell everyone watching this ticket
    const io = req.app.get("io");
    io.to(`ticket:${ticket._id}`).emit("ticketUpdated", {
      id: ticket._id,
      status: ticket.status,
      assignedTo: ticket.assignedTo,
    });

    res.status(200).json({ message: "Ticket updated", ticket });

    res.status(200).json({ message: "Ticket updated", ticket });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

module.exports = { createTicket, getTickets, getTicketById, updateTicket };
