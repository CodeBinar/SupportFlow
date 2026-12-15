const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const Ticket = require("../models/ticket.model");

function setupSocket(io) {
  // guard: runs once when a client tries to connect (same idea as protect)
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;

    if (!token) {
      return next(new Error("Not logged in"));
    }

    try {
      socket.user = jwt.verify(token, process.env.JWT_SECRET); // { id, role }
      next();
    } catch (error) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`Socket connected: ${socket.user.id} (${socket.user.role})`);

    // the client asks to join a ticket's room
    socket.on("joinTicket", async (ticketId, ack) => {
      const reply = typeof ack === "function" ? ack : () => {};

      if (!mongoose.isValidObjectId(ticketId)) {
        return reply({ ok: false, message: "Invalid ticket id" });
      }

      const ticket = await Ticket.findById(ticketId);
      if (!ticket) {
        return reply({ ok: false, message: "Ticket not found" });
      }

      // same permission rule as the REST API
      if (socket.user.role === "customer" && ticket.createdBy.toString() !== socket.user.id) {
        return reply({ ok: false, message: "You do not have permission" });
      }

      socket.join(`ticket:${ticketId}`);
      reply({ ok: true, message: "Joined ticket room" });
    });

    socket.on("leaveTicket", (ticketId) => {
      socket.leave(`ticket:${ticketId}`);
    });

    socket.on("disconnect", () => {
      console.log(`Socket disconnected: ${socket.user.id}`);
    });
  });
}

module.exports = setupSocket;