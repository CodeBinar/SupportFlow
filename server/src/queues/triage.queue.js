const { Queue } = require("bullmq");
const redis = require("../config/redis");
const { makeConnection } = require("./connection");
const { processTriage } = require("../services/triage.service");

const triageQueue = new Queue("ticket-triage", {
  connection: makeConnection({ enableOfflineQueue: false }), // fail fast if Redis is down
  defaultJobOptions: {
    attempts: 3, // try up to 3 times
    backoff: { type: "exponential", delay: 5000 }, // wait 5s, then 10s between tries
    removeOnComplete: 100, // keep only the last 100 finished jobs
    removeOnFail: 200, // keep the last 200 failed jobs, so we can inspect them
  },
});

triageQueue.on("error", () => {});

// adds a triage job; if Redis is not available it runs the triage right away instead
// this function never throws, so the ticket request can never break because of it
async function enqueueTriage(data) {
  try {
    if (redis.status !== "ready") {
      throw new Error("Redis is not ready");
    }
    await triageQueue.add("triage", data);
  } catch (error) {
    console.log("Queue unavailable, running triage directly:", error.message);
    try {
      await processTriage(data);
    } catch (err) {
      console.error("AI triage failed:", err.message);
    }
  }
}

module.exports = { triageQueue, enqueueTriage };