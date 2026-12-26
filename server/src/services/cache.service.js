const redis = require("../config/redis");

// every function swallows Redis errors, so a Redis outage acts like an empty cache
// and the app falls back to MongoDB instead of breaking

async function getCache(key) {
  try {
    const value = await redis.get(key);
    return value ? JSON.parse(value) : null;
  } catch (error) {
    return null;
  }
}

async function setCache(key, value, ttlSeconds) {
  try {
    await redis.set(key, JSON.stringify(value), "EX", ttlSeconds); // EX = expire after N seconds
  } catch (error) {
    // ignore: caching is only an optimization
  }
}

async function deleteCache(key) {
  try {
    await redis.del(key);
  } catch (error) {
    // ignore
  }
}

module.exports = { getCache, setCache, deleteCache };