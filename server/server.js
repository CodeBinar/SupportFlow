require("dotenv").config();
const http = require("http");
const { Server } = require("socket.io");
const app = require("./src/app");
const connectDB = require("./src/config/db");
const setupSocket = require("./src/socket/socket");
const { startTriageWorker } = require("./src/queues/triage.worker");

const PORT = process.env.PORT || 5000;

// wrap the Express app in a plain http server
const httpServer = http.createServer(app);

// attach Socket.IO to the same server
const io = new Server(httpServer, {
  cors: { origin: process.env.CLIENT_URL || "http://localhost:5173" },
});

setupSocket(io);
app.set("io", io); // lets controllers use it with req.app.get("io")

connectDB().then(() => {
  startTriageWorker(); // the worker runs inside this same process
  httpServer.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});