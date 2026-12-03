# GreyTech Digital Solutions — Full-Stack Blog Platform

A full-stack blogging application built for the Codomax Digital Solutions full-stack web development internship, branded as **GreyTech Digital Solutions**. It pairs a night-skyline frontend built with HTML5, CSS3, and vanilla JavaScript with a RESTful Node.js, Express, and MongoDB Atlas backend secured by JWT authentication.

## Features

- **Authentication & Session Security:** User registration (`POST /api/auth/register`), login (`POST /api/auth/login`), password reset (`POST /api/auth/forgot-password`), authenticated profile lookup (`GET /api/auth/me`), `bcryptjs` password hashing, and JSON Web Token (JWT) verification on protected routes.
- **Full CRUD Operations:** Create (`POST /api/blogs`), read all (`GET /api/blogs`), read single post (`GET /api/blogs/:id`), update (`PUT /api/blogs/:id`), and delete (`DELETE /api/blogs/:id`) blog posts persisted in MongoDB Atlas via Mongoose.
- **Live Search & Category Filtering:** Search across titles, content, categories, and authors alongside category filtering (`?search=...&category=...`), with local cache fallback when offline.
- **Personalized User Dashboard:** Displays the signed-in user's published posts (`GET /api/blogs/mine`), post counts, a modal editor, and post deletion controls.
- **Branded UI & Navigation:** Night skyline backdrop (`background.jpg`), dynamic navbar with an email-initial avatar dropdown showing the registered email and logout button, contextual back navigation on detail pages, interactive policy modal, and direct contact links.

## Tech Stack

- **Frontend:** HTML5, CSS3 (Flexbox, Grid, Modals, Responsive Media Queries), Vanilla JavaScript (ES6+)
- **Backend:** Node.js, Express.js, Mongoose, `jsonwebtoken`, `bcryptjs`, `cors`, `dotenv`
- **Database:** MongoDB Atlas (`Cluster0`)

## Project Structure

```text
codomax-internship-blog/
├── client/
│   ├── index.html          # Home feed with live search & category filter
│   ├── blog.html           # Single blog post detail view
│   ├── dashboard.html      # User dashboard with personal posts, edit modal & delete
│   ├── create-blog.html    # Create new blog post form
│   ├── login.html          # User sign-in page
│   ├── register.html       # New user registration page
│   ├── app.js              # API client, auth helpers, navbar & footer
│   ├── styles.css          # Theme, layout, modals & responsive styles
│   └── background.jpg      # Night skyline background image
├── server/
│   ├── models/
│   │   ├── User.js         # Mongoose User schema
│   │   └── Blog.js         # Mongoose Blog schema
│   ├── server.js           # Express server, JWT middleware & REST API routes
│   ├── package.json        # Backend dependencies
│   └── .env                # Local environment variables (ignored by Git)
├── .gitignore
└── README.md
```
