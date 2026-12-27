const Ticket = require("../models/ticket.model");
const aiService = require("./ai.service");

// does the triage and saves it; it throws on failure so the queue can retry
async function processTriage({ ticketId, title, description }) {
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
}

module.exports = { processTriage };