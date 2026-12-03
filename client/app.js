const API_BASE_URL = "http://localhost:5000/api";

const STORAGE_KEYS = {
  users: "codomax_blog_users",
  currentUser: "codomax_blog_current_user",
  token: "greytech_auth_token",
  blogs: "codomax_blog_posts",
};

const BRAND_NAME = "GreyTech Digital Solutions";
const POSTAL_ADDRESS = "Nairobi 00100 -00100";
const WHATSAPP_NUMBER = "0708097137";
const WHATSAPP_URL = "https://wa.me/254708097137";

const PAGES_WITH_MAIN_NAV = new Set([
  "index.html",
  "dashboard.html",
  "create-blog.html",
]);

const PROTECTED_PAGES = new Set(["dashboard.html", "create-blog.html"]);

const SOCIAL_LINKS = {
  instagram: "https://www.instagram.com/_aggrey20/",
  linkedin: "https://www.linkedin.com/in/agerey-ahoya/",
  twitter: "https://x.com/AggreyOwad88055",
  whatsapp: WHATSAPP_URL,
};

function getBlogId(blog) {
  if (!blog) return "";
  return String(blog._id || blog.id || "");
}

function getAuthToken() {
  return localStorage.getItem(STORAGE_KEYS.token) || "";
}

function setAuthToken(token) {
  if (token) {
    localStorage.setItem(STORAGE_KEYS.token, token);
  } else {
    localStorage.removeItem(STORAGE_KEYS.token);
  }
}

function getAuthHeaders(extraHeaders = {}) {
  const token = getAuthToken();
  const headers = { ...extraHeaders };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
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

function setCurrentUser(user, token) {
  if (user) {
    localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(user));
  } else {
    localStorage.removeItem(STORAGE_KEYS.currentUser);
  }

  if (typeof token === "string") {
    setAuthToken(token);
  } else if (!user) {
    setAuthToken("");
  }
}

function clearAuthSession() {
  setCurrentUser(null, "");
}

function isAuthenticated() {
  return Boolean(getAuthToken() && getCurrentUser());
}

function requireProtectedPage() {
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  if (PROTECTED_PAGES.has(currentPage) && !isAuthenticated()) {
    window.location.href = "login.html";
    return false;
  }
  return true;
}

function resolveUserEmail(user) {
  if (!user) return "";
  const directEmail =
    user.email || user.gmail || user.userEmail || user.mail || "";
  if (String(directEmail).trim()) {
    return String(directEmail).trim();
  }

  const users = getUsers();
  const matched = users.find(
    (u) =>
      (user.name &&
        u.name &&
        u.name.toLowerCase() === String(user.name).toLowerCase()) ||
      (user.username &&
        u.username &&
        u.username.toLowerCase() === String(user.username).toLowerCase())
  );

  return matched && matched.email ? String(matched.email).trim() : "";
}

function getEmailInitial(user) {
  const email = resolveUserEmail(user);
  if (email) {
    return email.charAt(0).toUpperCase();
  }
  const fallbackName = (user && (user.name || user.username)) || "U";
  return String(fallbackName).charAt(0).toUpperCase() || "U";
}

function goBackOneStep() {
  if (window.history.length > 1) {
    window.history.back();
  } else {
    window.location.href = "index.html";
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

async function fetchAllBlogs({ search = "", category = "" } = {}) {
  const query = new URLSearchParams();
  if (search && search.trim()) {
    query.set("search", search.trim());
  }
  if (category && category.trim() && category.trim().toLowerCase() !== "all") {
    query.set("category", category.trim());
  }

  const suffix = query.toString() ? `?${query.toString()}` : "";
  const response = await fetch(`${API_BASE_URL}/blogs${suffix}`);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }

  const data = await response.json();
  const list = Array.isArray(data) ? data : data.blogs || [];
  if (!suffix) {
    saveBlogs(list);
  }
  return list;
}

async function fetchMyBlogs() {
  const response = await fetch(`${API_BASE_URL}/blogs/mine`, {
    headers: getAuthHeaders(),
  });

  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearAuthSession();
    window.location.href = "login.html";
    throw new Error(data.message || "Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.message || `HTTP ${response.status}`);
  }

  return Array.isArray(data) ? data : data.blogs || [];
}

async function fetchBlogById(id) {
  const cleanId = String(id || "").trim();
  if (!cleanId || cleanId === "undefined" || cleanId === "null") {
    throw new Error("Missing blog ID");
  }

  try {
    const response = await fetch(
      `${API_BASE_URL}/blogs/${encodeURIComponent(cleanId)}`
    );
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

async function createBlogPost({ title, category, content }) {
  const response = await fetch(`${API_BASE_URL}/blogs`, {
    method: "POST",
    headers: getAuthHeaders({ "Content-Type": "application/json" }),
    body: JSON.stringify({ title, category, content }),
  });

  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearAuthSession();
    window.location.href = "login.html";
    throw new Error(data.message || "Please sign in to publish a blog.");
  }

  if (!response.ok) {
    throw new Error(data.message || `HTTP ${response.status}`);
  }

  return data.blog || data;
}

async function updateBlogById(id, { title, category, content }) {
  const cleanId = String(id || "").trim();
  if (!cleanId) {
    throw new Error("Missing blog ID");
  }

  const response = await fetch(
    `${API_BASE_URL}/blogs/${encodeURIComponent(cleanId)}`,
    {
      method: "PUT",
      headers: getAuthHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ title, category, content }),
    }
  );

  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearAuthSession();
    window.location.href = "login.html";
    throw new Error(data.message || "Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.message || `HTTP ${response.status}`);
  }

  return data.blog || data;
}

async function deleteBlogById(id) {
  const cleanId = String(id || "").trim();
  if (!cleanId) {
    throw new Error("Missing blog ID");
  }

  const response = await fetch(
    `${API_BASE_URL}/blogs/${encodeURIComponent(cleanId)}`,
    {
      method: "DELETE",
      headers: getAuthHeaders(),
    }
  );

  const data = await response.json().catch(() => ({}));
  if (response.status === 401) {
    clearAuthSession();
    window.location.href = "login.html";
    throw new Error(data.message || "Please sign in again.");
  }

  if (!response.ok) {
    throw new Error(data.message || `HTTP ${response.status}`);
  }

  return data;
}

function buildBlogDetailUrl(blog) {
  const postId = getBlogId(blog);
  return `blog.html?id=${encodeURIComponent(postId)}`;
}

function renderSubGreetingBar(navbar, currentPage, user) {
  const existingBar = document.getElementById("userGreetingBar");
  if (existingBar) {
    existingBar.remove();
  }

  const showBackButton = !PAGES_WITH_MAIN_NAV.has(currentPage);
  const displayName = user ? user.name || user.username || "User" : "";

  if (!showBackButton && !user) return;

  const subBar = document.createElement("div");
  subBar.id = "userGreetingBar";
  subBar.className = "sub-greeting-bar";
  subBar.innerHTML = `
    <div class="sub-greeting-inner">
      ${
        showBackButton
          ? `<button id="pageBackBtn" type="button" class="inpage-back-btn" aria-label="Go back one page">&larr; Back</button>`
          : `<span></span>`
      }
      ${
        user
          ? `<span class="greeting-text">Hello, <strong>${displayName}</strong></span>`
          : `<span></span>`
      }
    </div>
  `;

  navbar.insertAdjacentElement("afterend", subBar);

  const backBtn = document.getElementById("pageBackBtn");
  if (backBtn) {
    backBtn.addEventListener("click", goBackOneStep);
  }
}

function renderNavbar() {
  const navbar = document.getElementById("navbar");
  if (!navbar) return;

  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const user = getCurrentUser();
  const linkClass = (page) =>
    currentPage === page ? "nav-btn active" : "nav-btn";

  const email =
    resolveUserEmail(user) || "No email saved (sign in again to view)";
  const initial = getEmailInitial(user);

  const authControl = user
    ? `
      <div class="profile-menu-wrapper">
        <button
          id="profileBtn"
          type="button"
          class="profile-letter-btn"
          aria-label="Account menu"
          aria-expanded="false"
          title="${email}"
        >
          ${initial}
        </button>
        <div id="profileDropdown" class="profile-dropdown hidden" role="menu">
          <div class="profile-dropdown-label">Signed-in Email</div>
          <div id="profileEmailText" class="profile-dropdown-email">${email}</div>
          <hr class="profile-divider" />
          <button id="logoutBtn" type="button" class="logout-dropdown-btn" role="menuitem">
            Logout
          </button>
        </div>
      </div>
    `
    : `
      <a class="${linkClass("login.html")}" href="login.html">Login</a>
      <a class="${linkClass("register.html")}" href="register.html">Register</a>
    `;

  navbar.innerHTML = `
    <a class="brand" href="index.html">${BRAND_NAME}</a>
    <div class="nav-links">
      <a class="${linkClass("index.html")}" href="index.html">Home</a>
      <a class="${linkClass("dashboard.html")}" href="dashboard.html">Dashboard</a>
      <a class="${linkClass("create-blog.html")}" href="create-blog.html">Create Blog</a>
      ${authControl}
    </div>
  `;

  renderSubGreetingBar(navbar, currentPage, user);

  const profileBtn = document.getElementById("profileBtn");
  const profileDropdown = document.getElementById("profileDropdown");
  const logoutBtn = document.getElementById("logoutBtn");

  if (profileBtn && profileDropdown) {
    profileBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = !profileDropdown.classList.contains("hidden");
      profileDropdown.classList.toggle("hidden", isOpen);
      profileBtn.setAttribute("aria-expanded", String(!isOpen));
    });

    document.addEventListener("click", (event) => {
      if (
        !profileDropdown.contains(event.target) &&
        !profileBtn.contains(event.target)
      ) {
        profileDropdown.classList.add("hidden");
        profileBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      clearAuthSession();
      window.location.href = "login.html";
    });
  }
}

const POLICY_CONTENT = {
  privacy: {
    title: "Privacy Policy",
    body: `<p>${BRAND_NAME} respects your privacy. Account details such as your name and email address are used solely for authentication, displaying your profile badge, and attributing published articles.</p>`,
  },
  terms: {
    title: "Terms of Service",
    body: `<p>By accessing ${BRAND_NAME}, you agree to publish original or properly attributed content and use the platform responsibly without disrupting service availability.</p>`,
  },
  cookies: {
    title: "Data & Storage Policy",
    body: `<p>We store active session tokens, user metadata, and cached blog items locally in your browser alongside server-backed persistence in MongoDB.</p>`,
  },
};

function openPolicyModal(key) {
  const modal = document.getElementById("policyModal");
  const titleEl = document.getElementById("policyModalTitle");
  const bodyEl = document.getElementById("policyModalBody");
  const item = POLICY_CONTENT[key];
  if (!modal || !titleEl || !bodyEl || !item) return;

  titleEl.textContent = item.title;
  bodyEl.innerHTML = item.body;
  modal.classList.remove("hidden");
}

function renderContactFooter() {
  if (document.getElementById("siteFooter")) return;

  const footer = document.createElement("footer");
  footer.id = "siteFooter";
  footer.className = "site-footer";
  footer.innerHTML = `
    <div class="footer-grid">
      <div class="footer-col">
        <h3>${BRAND_NAME}</h3>
        <p class="footer-tagline">Digital solutions, software engineering insights, and community publishing.</p>
      </div>

      <div class="footer-col">
        <h4>Contact</h4>
        <div class="icon-only-socials" aria-label="Contact links">
          <a
            href="${SOCIAL_LINKS.instagram}"
            target="_blank"
            rel="noopener noreferrer"
            class="social-icon-tile ig-tile"
            aria-label="Instagram"
            title="Instagram"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect x="2.5" y="2.5" width="19" height="19" rx="5" />
              <circle cx="12" cy="12" r="4.2" />
              <circle cx="17.5" cy="6.5" r="1.1" fill="currentColor" stroke="none" />
            </svg>
          </a>

          <a
            href="${SOCIAL_LINKS.linkedin}"
            target="_blank"
            rel="noopener noreferrer"
            class="social-icon-tile li-tile"
            aria-label="LinkedIn"
            title="LinkedIn"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M6.94 8.5H3.56V19.5h3.38V8.5zM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92zM20.44 13.02c0-2.79-1.49-4.09-3.48-4.09-1.6 0-2.32.88-2.72 1.5V8.5h-3.38c.04.96 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.89.27-.66.87-1.35 1.89-1.35 1.33 0 1.86 1.01 1.86 2.5V19.5h3.38v-6.48z" />
            </svg>
          </a>

          <a
            href="${SOCIAL_LINKS.twitter}"
            target="_blank"
            rel="noopener noreferrer"
            class="social-icon-tile x-tile"
            aria-label="X"
            title="X"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
              <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
            </svg>
          </a>

          <a
            href="${SOCIAL_LINKS.whatsapp}"
            target="_blank"
            rel="noopener noreferrer"
            class="social-icon-tile wa-tile"
            aria-label="WhatsApp"
            title="WhatsApp"
          >
            <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
              <path d="M20.52 3.48A11.82 11.82 0 0 0 12.06 0C5.5 0 .16 5.34.16 11.9c0 2.1.55 4.15 1.59 5.96L0 24l6.3-1.65a11.85 11.85 0 0 0 5.76 1.47h.01c6.56 0 11.9-5.34 11.9-11.9 0-3.18-1.24-6.17-3.45-8.44zm-8.46 18.33h-.01a9.86 9.86 0 0 1-5.03-1.38l-.36-.21-3.74.98 1-3.65-.24-.37a9.84 9.84 0 0 1-1.51-5.26c0-5.45 4.44-9.89 9.9-9.89 2.64 0 5.12 1.03 6.99 2.9a9.83 9.83 0 0 1 2.9 7c0 5.45-4.44 9.88-9.9 9.88zm5.43-7.4c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.95 1.17-.17.2-.35.22-.65.07-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.07-.15-.67-1.62-.92-2.22-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.8.37-.27.3-1.05 1.02-1.05 2.5s1.07 2.9 1.22 3.1c.15.2 2.11 3.22 5.11 4.52.71.31 1.27.49 1.71.63.72.23 1.37.2 1.89.12.58-.09 1.76-.72 2.01-1.41.25-.7.25-1.3.17-1.42-.07-.12-.27-.2-.57-.35z" />
            </svg>
          </a>
        </div>
        <p class="footer-detail"><strong>Postal Address:</strong> ${POSTAL_ADDRESS}</p>
        <p class="footer-detail"><strong>Contact:</strong> <a href="${WHATSAPP_URL}" target="_blank" rel="noopener noreferrer">${WHATSAPP_NUMBER}</a></p>
      </div>

      <div class="footer-col">
        <h4>Policy</h4>
        <ul class="policy-list">
          <li><button type="button" class="policy-link-btn" data-policy="privacy">Privacy Policy</button></li>
          <li><button type="button" class="policy-link-btn" data-policy="terms">Terms of Service</button></li>
          <li><button type="button" class="policy-link-btn" data-policy="cookies">Data &amp; Storage Policy</button></li>
        </ul>
      </div>
    </div>

    <div class="footer-bottom">
      <span>&copy; ${new Date().getFullYear()} ${BRAND_NAME}. All rights reserved.</span>
    </div>

    <div id="policyModal" class="policy-modal hidden" role="dialog" aria-modal="true" aria-labelledby="policyModalTitle">
      <div class="policy-modal-card">
        <div class="policy-modal-header">
          <h3 id="policyModalTitle">Policy</h3>
          <button id="closePolicyModal" type="button" class="policy-close-btn" aria-label="Close policy">&times;</button>
        </div>
        <div id="policyModalBody" class="policy-modal-body"></div>
      </div>
    </div>
  `;

  document.body.appendChild(footer);

  footer.querySelectorAll(".policy-link-btn").forEach((btn) => {
    btn.addEventListener("click", () => openPolicyModal(btn.dataset.policy));
  });

  const modal = document.getElementById("policyModal");
  const closeBtn = document.getElementById("closePolicyModal");
  if (closeBtn && modal) {
    closeBtn.addEventListener("click", () => modal.classList.add("hidden"));
    modal.addEventListener("click", (e) => {
      if (e.target === modal) modal.classList.add("hidden");
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (!requireProtectedPage()) return;
  renderNavbar();
  renderContactFooter();
});