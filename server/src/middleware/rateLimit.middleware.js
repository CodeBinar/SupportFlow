const { rateLimit } = require("express-rate-limit");

// limits login attempts per IP address
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // 5 failed attempts per window
  skipSuccessfulRequests: true, // only failed logins count
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many login attempts. Try again in 15 minutes." },
});

// limits AI requests, so the free quota is not used up by accident
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  limit: 10, // 10 AI requests per minute
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many AI requests. Please wait a minute." },
});

module.exports = { loginLimiter, aiLimiter };