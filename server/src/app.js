const express = require("express");
const cors = require("cors");
const helmet = require("helmet");

const redis = require("./config/redis");
const authRoutes = require("./routes/auth.routes");
const ticketRoutes = require("./routes/ticket.routes");
const userRoutes = require("./routes/user.routes");
const dashboardRoutes = require("./routes/dashboard.routes");
const { notFound, errorHandler } = require("./middleware/error.middleware");

const app = express();

// needed when deployed behind Render/Railway, so rate limiting sees the real user IP
app.set("trust proxy", 1);

app.use(helmet()); // adds security headers
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", redis: redis.status === "ready" });
});

app.use("/api/auth", authRoutes);
app.use("/api/tickets", ticketRoutes);
app.use("/api/users", userRoutes);
app.use("/api/dashboard", dashboardRoutes);

// these two must stay LAST
app.use(notFound);
app.use(errorHandler);

module.exports = app;