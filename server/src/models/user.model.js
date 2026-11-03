const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
      unique: true, // no two users can share an email
      lowercase: true, // saves "A@x.com" as "a@x.com"
    },
    password: {
      type: String,
      required: true, // we will store the hashed password here, never the plain one
    },
    role: {
      type: String,
      enum: ["customer", "agent", "admin"],
      default: "customer", // everyone who signs up starts as a customer
    },
  },
  { timestamps: true } // adds createdAt and updatedAt automatically
);

module.exports = mongoose.model("User", userSchema);