const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Temporary in-memory arrays (will move to MongoDB in Module 03)
const users = [];
const blogs = [
  {
    id: "1",
    title: "Welcome to the Backend API",
    category: "Backend",
    content: "This blog post is served from the Node.js + Express backend.",
    author: "System",
    authorEmail: null,
    createdAt: new Date().toISOString(),
  },
];

// Health check
app.get("/api/health", (req, res) => {
  res.json({ status: "ok", message: "Backend server is running" });
});

// User Registration API
app.post("/api/auth/register", (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: "Name, email, and password are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const exists = users.some((u) => u.email === normalizedEmail);

  if (exists) {
    return res.status(409).json({ message: "An account with this email already exists." });
  }

  const newUser = {
    id: String(Date.now()),
    name: name.trim(),
    email: normalizedEmail,
    password,
  };

  users.push(newUser);

  return res.status(201).json({
    message: "Registration successful.",
    user: { id: newUser.id, name: newUser.name, email: newUser.email },
  });
});

// User Login API
app.post("/api/auth/login", (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: "Email and password are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalizedEmail && u.password === password);

  if (!user) {
    return res.status(401).json({ message: "Invalid email or password." });
  }

  return res.json({
    message: "Login successful.",
    user: { id: user.id, name: user.name, email: user.email },
  });
});

// Forgot Password API
app.post("/api/auth/forgot-password", (req, res) => {
  const { email, newPassword } = req.body;

  if (!email || !newPassword) {
    return res.status(400).json({ message: "Email and new password are required." });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const userIndex = users.findIndex((u) => u.email === normalizedEmail);

  if (userIndex === -1) {
    return res.status(404).json({ message: "No account found with that email address." });
  }

  users[userIndex].password = newPassword;

  return res.json({ message: "Password updated successfully." });
});

// Get All Blogs API
app.get("/api/blogs", (req, res) => {
  return res.json({ blogs });
});

// Create Blog API
app.post("/api/blogs", (req, res) => {
  const { title, category, content, author, authorEmail } = req.body;

  if (!title || !content) {
    return res.status(400).json({ message: "Title and content are required." });
  }

  const newBlog = {
    id: String(Date.now()),
    title: title.trim(),
    category: category || "General",
    content: content.trim(),
    author: author || "Guest Writer",
    authorEmail: authorEmail || null,
    createdAt: new Date().toISOString(),
  };

  blogs.push(newBlog);

  return res.status(201).json({
    message: "Blog created successfully.",
    blog: newBlog,
  });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});