const IORedis = require("ioredis");

function makeConnection(extraOptions = {}) {
  const connection = new IORedis(process.env.REDIS_URL || "redis://127.0.0.1:6379", extraOptions);
  connection.on("error", () => {}); // config/redis.js already prints the one-time warning
  return connection;
}

module.exports = { makeConnection };