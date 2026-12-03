const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const User = require("./models/User");
const Blog = require("./models/Blog");

const app = express();
const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;
const JWT_SECRET = process.env.JWT_SECRET || "greytech_dev_jwt_secret_change_me";

app.use(cors());
app.use(express.json());

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function signToken(user) {
  return jwt.sign(
    {
      id: String(user._id),
      name: user.name,
      email: String(user.email).trim().toLowerCase(),
    },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || "";
  if (!authHeader.startsWith("Bearer ")) {
    return res
      .status(401)
      .json({ message: "Authentication token required. Please log in." });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res
      .status(401)
      .json({ message: "Invalid authorization header." });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = {
      id: decoded.id,
      name: decoded.name,
      email: String(decoded.email || "").trim().toLowerCase(),
    };
    return next();
  } catch {
    return res
      .status(401)
      .json({ message: "Session expired or invalid token. Please log in again." });
  }
}

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Backend server is running" });
});

// Register API (returns JWT token + user)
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

    const userPayload = {
      id: newUser._id,
      name: newUser.name,
      email: newUser.email,
    };
    const token = signToken(newUser);

    return res.status(201).json({
      message: "Registration successful.",
      token,
      user: userPayload,
    });
  } catch (err) {
    console.error("Register error:", err.message);
    return res
      .status(500)
      .json({ message: "Server error during registration." });
  }
});

// Login API (returns JWT token + user)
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

    const userPayload = { id: user._id, name: user.name, email: user.email };
    const token = signToken(user);

    return res.json({
      message: "Login successful.",
      token,
      user: userPayload,
    });
  } catch (err) {
    console.error("Login error:", err.message);
    return res.status(500).json({ message: "Server error during login." });
  }
});

// Protected Current User Profile Route
app.get("/api/auth/me", requireAuth, async (req, res) => {
  try {
    const dbUser = await User.findById(req.user.id).select("_id name email createdAt");
    if (!dbUser) {
      return res.status(404).json({ message: "User account not found." });
    }
    return res.json({
      user: {
        id: dbUser._id,
        name: dbUser.name,
        email: dbUser.email,
        createdAt: dbUser.createdAt,
      },
    });
  } catch (err) {
    console.error("Auth me error:", err.message);
    return res.status(500).json({ message: "Failed to verify user session." });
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

// Public: Get All Blogs API (with optional ?search= and ?category= filters)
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

// Protected: Get Only Logged-In User's Blogs for Dashboard
app.get("/api/blogs/mine", requireAuth, async (req, res) => {
  try {
    const emailPattern = new RegExp(`^${escapeRegex(req.user.email)}$`, "i");
    const namePattern = req.user.name
      ? new RegExp(`^${escapeRegex(req.user.name)}$`, "i")
      : null;

    const ownerConditions = [{ authorEmail: emailPattern }];
    if (namePattern) {
      ownerConditions.push({
        $and: [
          { $or: [{ authorEmail: null }, { authorEmail: "" }, { authorEmail: { $exists: false } }] },
          { author: namePattern },
        ],
      });
    }

    const blogs = await Blog.find({ $or: ownerConditions }).sort({ createdAt: 1 });
    return res.json({ blogs });
  } catch (err) {
    console.error("Get user blogs error:", err.message);
    return res.status(500).json({ message: "Failed to load your blogs." });
  }
});

// Public: Get Single Blog by ID API
app.get("/api/blogs/:id", async (req, res) => {
  try {
    const blog = await Blog.findById(req.params.id);
    if (!blog) {
      return res.status(404).json({ message: "Blog post not found." });
    }
    return res.json({ blog });
  } catch {
    return res.status(400).json({ message: "Invalid blog ID." });
  }
});

// Protected: Create Blog API
app.post("/api/blogs", requireAuth, async (req, res) => {
  try {
    const { title, category, content } = req.body;

    if (!title || !content) {
      return res
        .status(400)
        .json({ message: "Title and content are required." });
    }

    const newBlog = await Blog.create({
      title: title.trim(),
      category: category || "General",
      content: content.trim(),
      author: req.user.name || "Authenticated Writer",
      authorEmail: req.user.email,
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

// Protected: Update Blog by ID API
app.put("/api/blogs/:id", requireAuth, async (req, res) => {
  try {
    const existing = await Blog.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Blog post not found." });
    }

    if (
      existing.authorEmail &&
      existing.authorEmail.trim().toLowerCase() !== req.user.email
    ) {
      return res
        .status(403)
        .json({ message: "You can only edit your own blog posts." });
    }

    const { title, category, content } = req.body;
    if (!title || !content) {
      return res
        .status(400)
        .json({ message: "Title and content are required." });
    }

    existing.title = title.trim();
    existing.content = content.trim();
    if (category && category.trim()) {
      existing.category = category.trim();
    }
    if (!existing.authorEmail) {
      existing.authorEmail = req.user.email;
    }

    const updatedBlog = await existing.save();

    return res.json({
      message: "Blog updated successfully.",
      blog: updatedBlog,
    });
  } catch (err) {
    console.error("Update blog error:", err.message);
    return res.status(400).json({ message: "Invalid blog ID or update data." });
  }
});

// Protected: Delete Blog by ID API
app.delete("/api/blogs/:id", requireAuth, async (req, res) => {
  try {
    const existing = await Blog.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ message: "Blog post not found." });
    }

    if (
      existing.authorEmail &&
      existing.authorEmail.trim().toLowerCase() !== req.user.email
    ) {
      return res
        .status(403)
        .json({ message: "You can only delete your own blog posts." });
    }

    await existing.deleteOne();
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

if (require.main === module) {
  startServer();
} else if (MONGO_URI && mongoose.connection.readyState === 0) {
  mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 10000 }).catch((err) => {
    console.error("MongoDB serverless connection error:", err);
  });
}

module.exports = app;