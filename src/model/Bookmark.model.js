
const mongoose = require("mongoose");

const bookmarkSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    creator: {
      type: String,
      trim: true,
      default: null,
    },

    platform: {
      type: String,
      trim: true,
      default: null,
    },

    link: {
      type: String,
      required: true,
      trim: true,
    },

    folder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Folder",
      default: null,
    },

    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    isPinned: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

bookmarkSchema.index({ user: 1, category: 1 });

module.exports = mongoose.model("Bookmark", bookmarkSchema);
