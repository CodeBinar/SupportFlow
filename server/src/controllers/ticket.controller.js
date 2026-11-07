const Ticket = require("../models/ticket.model");

async function createTicket(req, res) {
  try {
    const { title, description, category, priority } = req.body;

    if (!title || !description) {
      return res.status(400).json({ message: "Title and description are required" });
    }

    // createdBy comes from the token (req.user), never from the request body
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
    // customers only see their own tickets; agents and admins see all
    let filter = {};
    if (req.user.role === "customer") {
      filter = { createdBy: req.user.id };
    }

    const tickets = await Ticket.find(filter)
      .populate("createdBy", "name email") // replace the id with name and email
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 }); // newest first

    res.status(200).json({ count: tickets.length, tickets });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

//this data is sent to the react fronend to be displayed in the ticket list and ticket details pages. It includes the ticket's title, description, category, priority, status, createdBy (user who created the ticket), assignedTo (user assigned to the ticket), and timestamps for creation and last update.  

module.exports = { createTicket, getTickets };
