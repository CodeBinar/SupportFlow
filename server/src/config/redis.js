const Redis = require("ioredis");

const redis = new Redis(process.env.REDIS_URL || "redis://127.0.0.1:6379", {
  enableOfflineQueue: false, // if Redis is down, commands fail at once instead of waiting
  maxRetriesPerRequest: 1,
  retryStrategy: (attempt) => Math.min(attempt * 500, 5000), // keep trying to reconnect, up to every 5 seconds
});

let warned = false; // so a Redis outage prints one line, not hundreds

redis.on("ready", () => {
  warned = false;
  console.log("Redis connected");
});

redis.on("error", (err) => {
  if (!warned) {
    console.log("Redis unavailable, continuing without it:", err.code || err.message);
    warned = true;
  }
});

module.exports = redis;