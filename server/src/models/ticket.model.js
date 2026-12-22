const mongoose = require("mongoose");

const ticketSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true, // removes extra spaces at the start and end
    },
    description: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      enum: ["billing", "technical", "account", "other"],
      default: "other",
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      default: "medium",
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "resolved"],
      default: "open", // every new ticket starts as open
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User", // points to a document in the users collection
      required: true,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null, // nobody is assigned at first
    },
        aiCategory: {
      type: String,
      enum: ["billing", "technical", "account", "other"],
    },
    aiPriority: {
      type: String,
      enum: ["low", "medium", "high"],
    },
    aiReason: {
      type: String,
    },
  },
  { timestamps: true }
);

ticketSchema.index({ createdBy: 1, createdAt: -1 }); // fast "my tickets, newest first"
ticketSchema.index({ status: 1, priority: 1 }); // fast filtering and dashboard counts

module.exports = mongoose.model("Ticket", ticketSchema);