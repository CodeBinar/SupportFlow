const { rateLimit } = require("express-rate-limit");
const RedisStore = require("../services/redisStore");

// limits login attempts per IP address
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // 5 failed attempts per window
  skipSuccessfulRequests: true, // only failed logins count
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore("rl:login:"),
  passOnStoreError: true, // if Redis is down, let the request through instead of failing
  message: { message: "Too many login attempts. Try again in 15 minutes." },
});

// limits AI requests, so the free quota is not used up by accident
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 10, // 10 AI requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore("rl:ai:"),
  passOnStoreError: true,
  message: { message: "Too many AI requests. Please wait a minute." },
});

module.exports = { loginLimiter, aiLimiter };