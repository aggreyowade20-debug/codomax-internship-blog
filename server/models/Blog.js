const mongoose = require("mongoose");

const blogSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "General", trim: true },
    content: { type: String, required: true },
    author: { type: String, default: "Guest Writer" },
    authorEmail: { type: String, default: null },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Blog", blogSchema);