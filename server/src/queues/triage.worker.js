const { Worker } = require("bullmq");
const { makeConnection } = require("./connection");
const { processTriage } = require("../services/triage.service");

function startTriageWorker() {
  const worker = new Worker(
    "ticket-triage",
    async (job) => {
      await processTriage(job.data); // if this throws, BullMQ retries the job
    },
    {
      connection: makeConnection({ maxRetriesPerRequest: null }), // workers require this setting
      concurrency: 2, // at most 2 jobs at the same time
      limiter: { max: 20, duration: 60000 }, // at most 20 jobs per minute, to protect the free AI quota
    }
  );

  worker.on("completed", (job) => {
    console.log(`Triage job ${job.id} done`);
  });

  worker.on("failed", (job, error) => {
    console.error(
      `Triage job ${job?.id} failed (attempt ${job?.attemptsMade}/${job?.opts?.attempts}):`,
      error.message
    );
  });

  worker.on("error", () => {}); // connection problems are already reported elsewhere

  return worker;
}

module.exports = { startTriageWorker };