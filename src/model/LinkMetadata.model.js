
const mongoose = require("mongoose");

const linkMetadataSchema = new mongoose.Schema({
  normalizedUrl: {
    type: String,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    default: null,
  },
  creator: {
    type: String,
    default: null,
  },
  platform: {
    type: String,
    default: "Website",
  },
  expiresAt: {
    type: Date,
    required: true,
    index: { expires: 0 },
  },
});

module.exports = mongoose.model("LinkMetadata", linkMetadataSchema);
