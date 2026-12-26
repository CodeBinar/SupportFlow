const Ticket = require("../models/ticket.model");
const { getCache, setCache } = require("../services/cache.service");

const CACHE_KEY = "dashboard:stats";
const CACHE_TTL = 60; // seconds

// turns [{ _id: "open", count: 3 }, ...] into { open: 3, in_progress: 0, resolved: 0 }
// so missing groups show 0 instead of being absent
function toCounts(groups, keys) {
  const result = {};
  keys.forEach((key) => (result[key] = 0));
  groups.forEach((g) => (result[g._id] = g.count));
  return result;
}

// the slow part: all the MongoDB queries
async function computeStats() {
  // run all the queries at the same time instead of one after another
  const [total, statusGroups, priorityGroups, agentGroups] = await Promise.all([
    Ticket.countDocuments(),

    Ticket.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),

    Ticket.aggregate([{ $group: { _id: "$priority", count: { $sum: 1 } } }]),

    // workload per agent
    Ticket.aggregate([
      { $match: { assignedTo: { $ne: null } } },
      {
        $group: {
          _id: "$assignedTo",
          total: { $sum: 1 },
          active: { $sum: { $cond: [{ $ne: ["$status", "resolved"] }, 1, 0] } },
        },
      },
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

  return {
    total,
    byStatus: toCounts(statusGroups, ["open", "in_progress", "resolved"]),
    byPriority: toCounts(priorityGroups, ["low", "medium", "high"]),
    perAgent: agentGroups,
    generatedAt: new Date(),
  };
}

async function getStats(req, res) {
  try {
    const startTime = Date.now();

    // 1. try Redis first
    const cached = await getCache(CACHE_KEY);
    if (cached) {
      return res.status(200).json({ ...cached, cached: true, timeMs: Date.now() - startTime });
    }

    // 2. cache miss: compute from MongoDB, then save the result for next time
    const stats = await computeStats();
    await setCache(CACHE_KEY, stats, CACHE_TTL);

    res.status(200).json({ ...stats, cached: false, timeMs: Date.now() - startTime });
  } catch (error) {
    res.status(500).json({ message: "Server error", error: error.message });
  }
}

module.exports = { getStats };