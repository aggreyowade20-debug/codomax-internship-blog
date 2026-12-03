const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");
const Blog = require("./models/Blog");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

app.use(cors());
app.use(express.json());

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Backend server is running" });
});

// Register API
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Name, email, and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    return res.status(201).json({
      message: "Registration successful.",
      user: { id: newUser._id, name: newUser.name, email: newUser.email },
    });
  } catch (err) {
    console.error("Register error:", err.message);
    return res
      .status(500)
      .json({ message: "Server error during registration." });
  }
});

// Login API
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    return res.json({
      message: "Login successful.",
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ message: "Server error during login." });
  }
});

// Forgot Password API
app.post("/api/auth/forgot-password", async (req, res) => {
  try {
    const { email, newPassword } = req.body;

    if (!email || !newPassword) {
      return res
        .status(400)
        .json({ message: "Email and new password are required." });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      return res
        .status(404)
        .json({ message: "No account found with that email address." });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    return res.json({ message: "Password updated successfully." });
  } catch (err) {
    console.error("Forgot password error:", err.message);
    return res
      .status(500)
      .json({ message: "Server error updating password." });
  }
});

// Get All Blogs API (with optional ?search= and ?category= filters)
app.get("/api/blogs", async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = {};

    if (category && category.trim() && category.trim().toLowerCase() !== "all") {
      filter.category = new RegExp(`^${escapeRegex(category.trim())}$`, "i");
    }

    if (search && search.trim()) {
      const pattern = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { title: pattern },
        { content: pattern },
        { category: pattern },
        { author: pattern },
      ];
    }

    const blogs = await Blog.find(filter).sort({ createdAt: 1 });
    return res.json({ blogs });
  } catch (err) {
    console.error("Get blogs error:", err.message);
    return res.status(500).json({ message: "Failed to load blogs." });
  }
});

// Get Single Blog by ID API
app.get("/api/blogs/:id", async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: "Blog post not found." });
    }
    return res.json({ blog });
  } catch (err) {
    return res.status(400).json({ message: "Invalid blog ID." });
  }
});

// Create Blog API
app.post("/api/blogs", async (req, res) => {
  try {
    const { title, category, content, author, authorEmail } = req.body;

    if (!title || !content) {
      return res
        .status(400)
        .json({ message: "Title and content are required." });
    }

    const newBlog = await Blog.create({
      title: title.trim(),
      category: category || "General",
      content: content.trim(),
      author: author || "Guest Writer",
      authorEmail: authorEmail ? authorEmail.trim().toLowerCase() : null,
    });

    return res.status(201).json({
      message: "Blog created successfully.",
      blog: newBlog,
    });
  } catch (err) {
    console.error("Create blog error:", err.message);
    return res.status(500).json({ message: "Failed to create blog." });
  }
});

// Update Blog by ID API
app.put("/api/blogs/:id", async (req, res) => {
  try {
    const { title, category, content } = req.body;

    if (!title || !content) {
      return res
        .status(400)
        .json({ message: "Title and content are required." });
    }

    const updatedFields = {
      title: title.trim(),
      content: content.trim(),
    };

    if (category && category.trim()) {
      updatedFields.category = category.trim();
    }

    const updatedBlog = await Blog.findByIdAndUpdate(
      req.params.id,
      updatedFields,
      { new: true, runValidators: true }
    );

    if (!updatedBlog) {
      return res.status(404).json({ message: "Blog post not found." });
    }

    return res.json({
      message: "Blog updated successfully.",
      blog: updatedBlog,
    });
  } catch (err) {
    console.error("Update blog error:", err.message);
    return res.status(400).json({ message: "Invalid blog ID or update data." });
  }
});

// Delete Blog by ID API
app.delete("/api/blogs/:id", async (req, res) => {
  try {
    const deletedBlog = await Blog.findByIdAndDelete(req.params.id);

    if (!deletedBlog) {
      return res.status(404).json({ message: "Blog post not found." });
    }

    return res.json({ message: "Blog deleted successfully." });
  } catch (err) {
    console.error("Delete blog error:", err.message);
    return res.status(400).json({ message: "Invalid blog ID." });
  }
});

async function startServer() {
  if (!MONGO_URI) {
    console.error("Missing MONGO_URI in server/.env");
    process.exit(1);
  }

  try {
    await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 });
    console.log("Connected to MongoDB");
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error("MongoDB connection failed:", err);
    process.exit(1);
  }
}

startServer();