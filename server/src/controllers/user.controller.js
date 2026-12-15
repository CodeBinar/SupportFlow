const mongoose = require("mongoose");
const User = require("../models/user.model");

const allowedRoles = ["customer", "agent", "admin"];

// admin: list all users, optionally filtered like /api/users?role=agent
async function getUsers(req, res) {
  try {
    const filter = {};
    if (req.query.role) {
      filter.role = req.query.role;
    }

    const users = await User.find(filter)
      .select("-password") // never send the hashed password
      .sort({ createdAt: -1 });

    res.status(200).json({ count: users.length, users });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

// agent/admin: list staff for the "assign to" dropdown
async function getAgents(req, res) {
  try {
    const agents = await User.find({ role: { $in: ["agent", "admin"] } })
      .select("name email role");

    res.status(200).json({ count: agents.length, agents });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

// admin: change a user's role
async function updateUserRole(req, res) {
  try {
    const { id } = req.params;
    const { role } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid user id" });
    }

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({ message: "Role must be customer, agent or admin" });
    }

    // stops an admin from locking themselves out by accident
    if (id === req.user.id) {
      return res.status(400).json({ message: "You cannot change your own role" });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    user.role = role;
    await user.save();

    res.status(200).json({
      message: "Role updated",
      user: { id: user._id, name: user.name, email: user.email, role: user.role },
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

module.exports = { getUsers, getAgents, updateUserRole };