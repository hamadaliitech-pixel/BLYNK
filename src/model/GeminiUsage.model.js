const mongoose = require("mongoose");

const geminiUsageSchema = new mongoose.Schema({
  date: {
    type: String,
    required: true,
    unique: true,
  },
  calls: {
    type: Number,
    default: 0,
  },
  users: {
    type: Map,
    of: Number,
    default: {},
  },
});

module.exports = mongoose.model("GeminiUsage", geminiUsageSchema);