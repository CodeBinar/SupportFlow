const Ticket = require("../models/ticket.model");

// turns [{ _id: "open", count: 3 }, ...] into { open: 3, in_progress: 0, resolved: 0 }
// so missing groups show 0 instead of being absent
function toCounts(groups, keys) {
  const result = {};
  keys.forEach((key) => (result[key] = 0));
  groups.forEach((g) => (result[g._id] = g.count));
  return result;
}

async function getStats(req, res) {
  try {
    const startTime = Date.now(); // used later to compare speed with Redis

    // run all the queries at the same time instead of one after another
    const [total, statusGroups, priorityGroups, agentGroups] = await Promise.all([
      Ticket.countDocuments(),

      // group tickets by status and count each group
      Ticket.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),

      // group tickets by priority and count each group
      Ticket.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),

      // workload per agent
      Ticket.aggregate([
        { $match: { assignedTo: { $ne: null } } }, // only assigned tickets
        {
          $group: {
            _id: "$assignedTo", // one group per agent
            total: { $sum: 1 },
            active: { $sum: { $cond: [{ $ne: ["$status", "resolved"] }, 1, 0] } },
          },
        },
        // replace the agent id with the agent's details from the users collection
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "agent" } },
        { $unwind: "$agent" },
        {
          $project: {
            _id: 0,
            agentId: "$_id",
            name: "$agent.name",
            email: "$agent.email",
            total: 1,
            active: 1,
          },
        },
      ]),
    ]);

    res.status(200).json({
      total,
      byStatus: toCounts(statusGroups, ["open", "in_progress", "resolved"]),
      byPriority: toCounts(priorityGroups, ["low", "medium", "high"]),
      perAgent: agentGroups,
      generatedAt: new Date(),
      timeMs: Date.now() - startTime,
    });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

module.exports = { getStats };