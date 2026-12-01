const API_BASE_URL = "http://localhost:5000/api";

const STORAGE_KEYS = {
  users: "codomax_blog_users",
  currentUser: "codomax_blog_current_user",
  blogs: "codomax_blog_posts",
};

function getBlogId(blog) {
  if (!blog) return "";
  return String(blog._id || blog.id || "");
}

function getUsers() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.users)) || [];
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(users));
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.currentUser)) || null;
  } catch {
    return null;
  }
}

function setCurrentUser(user) {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }
}

function getLocalBlogs() {
  try {
    const existing = JSON.parse(localStorage.getItem(STORAGE_KEYS.blogs));
    if (Array.isArray(existing) && existing.length > 0) {
      return existing;
    }
  } catch {
    // Fall back to starter blogs
  }

  const starterBlogs = [
    {
      id: "1",
      title: "Building Clean Frontend Layouts",
      category: "Frontend",
      author: "Demo Author",
      authorEmail: "demo@example.com",
      content:
        "Structuring clean HTML pages, reusable CSS styles, and responsive layouts makes full-stack development much smoother.",
      createdAt: new Date().toISOString(),
    },
    {
      id: "2",
      title: "Planning Your Full-Stack Workflow",
      category: "Web Dev",
      author: "Demo Author",
      authorEmail: "demo@example.com",
      content:
        "Start with a clear interface and working user flows first, then connect a backend API and database in later modules.",
      createdAt: new Date().toISOString(),
    },
  ];

  localStorage.setItem(STORAGE_KEYS.blogs, JSON.stringify(starterBlogs));
  return starterBlogs;
}

function saveBlogs(blogs) {
  localStorage.setItem(STORAGE_KEYS.blogs, JSON.stringify(blogs));
}

async function fetchAllBlogs() {
  try {
    const response = await fetch(`${API_BASE_URL}/blogs`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = await response.json();
    const list = Array.isArray(data) ? data : data.blogs;
    if (Array.isArray(list)) {
      saveBlogs(list);
      return list;
    }
    return getLocalBlogs();
  } catch {
    return getLocalBlogs();
  }
}

async function fetchBlogById(id) {
  const cleanId = String(id || "").trim();
  if (!cleanId || cleanId === "undefined" || cleanId === "null") {
    throw new Error("Missing blog ID");
  }

  try {
    const response = await fetch(`${API_BASE_URL}/blogs/${encodeURIComponent(cleanId)}`);
    if (response.ok) {
      const data = await response.json();
      return data.blog || data;
    }
  } catch {
    // Try local cache fallback below
  }

  const localMatch = getLocalBlogs().find((item) => getBlogId(item) === cleanId);
  if (localMatch) {
    return localMatch;
  }

  throw new Error("Blog post not found");
}

function buildBlogDetailUrl(blog) {
  const postId = getBlogId(blog);
  return `blog.html?id=${encodeURIComponent(postId)}`;
}

function renderNavbar() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const user = getCurrentUser();
  const linkClass = (page) => (currentPage === page ? "active" : "");

  navbar.innerHTML = `
    <a class="brand" href="index.html">GreyTech Digital Solutions</a>
    <div class="nav-links">
      <a class="${linkClass("index.html")}" href="index.html">Home</a>
      <a class="${linkClass("dashboard.html")}" href="dashboard.html">Dashboard</a>
      <a class="${linkClass("create-blog.html")}" href="create-blog.html">Create Blog</a>
      ${
        user
          ? `<span>Hello, ${user.name}</span><button id="logoutBtn" type="button">Logout</button>`
          : `<a class="${linkClass("login.html")}" href="login.html">Login</a>
             <a class="${linkClass("register.html")}" href="register.html">Register</a>`
      }
    </div>
  `;

  const logoutBtn = document.getElementById("logoutBtn");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      setCurrentUser(null);
      window.location.href = "login.html";
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  renderNavbar();
});