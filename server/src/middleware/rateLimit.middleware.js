const { rateLimit } = require("express-rate-limit");

// limits login attempts per IP address
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 5, // 5 failed attempts per window
  skipSuccessfulRequests: true, // only failed logins count
  standardHeaders: true, // sends RateLimit-* headers
  legacyHeaders: false,
  message: { message: "Too many login attempts. Try again in 15 minutes." },
});

module.exports = { loginLimiter };