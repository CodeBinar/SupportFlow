const mongoose = require("mongoose");
const Ticket = require("../models/ticket.model");
const User = require("../models/user.model");
const aiService = require("../services/ai.service");

// runs after the response was sent, so the customer never waits for the AI
async function runTriage(ticketId, title, description) {
  try {
    const result = await aiService.triageTicket(title, description);
    if (!result) {
      console.log("AI triage skipped: AI_API_KEY is not set");
      return;
    }

    await Ticket.findByIdAndUpdate(ticketId, {
      aiCategory: result.category,
      aiPriority: result.priority,
      aiReason: result.reason,
    });
    console.log("AI triage saved:", result.category, result.priority);
  } catch (error) {
    console.error("AI triage failed:", error.message);
  }
}

async function createTicket(req, res) {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      return res
        .status(400)
        .json({ message: "Title and description are required" });
    }

    const ticket = await Ticket.create({
      title,
      description,
      category,
      priority,
      createdBy: req.user.id,
    });

    res.status(201).json({ message: "Ticket created", ticket });

    runTriage(ticket._id, title, description); // no await on purpose
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

async function getTickets(req, res) {
  try {
    const { status, priority, category, search } = req.query;

    // page and limit, with safe defaults (limit can never be above 50)
    const page = Math.max(parseInt(req.query.page) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit) || 10, 1), 50);

    // reject filter values we don't recognise
    const allowed = {
      status: ["open", "in_progress", "resolved"],
      priority: ["low", "medium", "high"],
      category: ["billing", "technical", "account", "other"],
    };
    if (status && !allowed.status.includes(status)) {
      return res.status(400).json({ message: "Invalid status filter" });
    }
    if (priority && !allowed.priority.includes(priority)) {
      return res.status(400).json({ message: "Invalid priority filter" });
    }
    if (category && !allowed.category.includes(category)) {
      return res.status(400).json({ message: "Invalid category filter" });
    }

    // build the filter step by step
    const filter = {};

    // customers only see their own tickets (the permission rule stays)
    if (req.user.role === "customer") {
      filter.createdBy = req.user.id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    if (search) {
      // escape special characters so the search text is treated as plain text
      const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { title: { $regex: safeSearch, $options: "i" } }, // "i" = ignore upper/lower case
        { description: { $regex: safeSearch, $options: "i" } },
      ];
    }

    // get one page of tickets and the total count at the same time
    const [tickets, total] = await Promise.all([
      Ticket.find(filter)
        .populate("createdBy", "name email")
        .populate("assignedTo", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit) // skip the tickets from earlier pages
        .limit(limit),
      Ticket.countDocuments(filter),
    ]);

    res.status(200).json({
      count: tickets.length,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      tickets,
    });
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
    if (
      req.user.role === "customer" &&
      ticket.createdBy._id.toString() !== req.user.id
    ) {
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
    const { status, assignedTo, category, priority } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid ticket id" });
    }

    if (!status && !assignedTo && !category && !priority) {
      return res.status(400).json({ message: "Send something to update" });
    }

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ message: "Ticket not found" });
    }

    if (status) {
      if (!["open", "in_progress", "resolved"].includes(status)) {
        return res.status(400).json({ message: "Invalid status" });
      }
      ticket.status = status;
    }

    if (category) {
      if (!["billing", "technical", "account", "other"].includes(category)) {
        return res.status(400).json({ message: "Invalid category" });
      }
      ticket.category = category;
    }

    if (priority) {
      if (!["low", "medium", "high"].includes(priority)) {
        return res.status(400).json({ message: "Invalid priority" });
      }
      ticket.priority = priority;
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

    // tell everyone watching this ticket
    const io = req.app.get("io");
    io.to(`ticket:${ticket._id}`).emit("ticketUpdated", {
      id: ticket._id,
      status: ticket.status,
      assignedTo: ticket.assignedTo,
    });

    res.status(200).json({ message: "Ticket updated", ticket });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

module.exports = { createTicket, getTickets, getTicketById, updateTicket };
