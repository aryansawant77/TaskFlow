# TaskFlow — Personal Task Management Application

[![React](https://img.shields.io/badge/React-19.3.1-61DAFB?logo=react&logoColor=white)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.4.4-646CFF?logo=vite&logoColor=white)](https://vite.dev/)
[![Node.js](https://img.shields.io/badge/Node.js-Express%205.3-339933?logo=node.js&logoColor=white)](https://expressjs.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas%20%2F%20Mongoose%209-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Automated Tests](https://img.shields.io/badge/Automated%20Tests-154%2F154%20Passing-22C55E)](docs/FINAL_TEST_REPORT.md)

A secure, multi-user personal task management full-stack MERN application developed for the **GetFly Technologies React.js Internship Assignment**. TaskFlow enables every registered user to maintain an independent, private task workspace where all task creation, viewing, filtering, statistics, and mutations are strictly scoped and enforced by the Express backend and MongoDB.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Application Features](#application-features)
- [Application Screenshots](#application-screenshots)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Project Structure](#project-structure)
- [Database Design](#database-design)
- [Authentication and Task Privacy](#authentication-and-task-privacy)
- [Installation and Local Setup](#installation-and-local-setup)
- [Environment Variables](#environment-variables)
- [Running the Application](#running-the-application)
- [REST API Documentation](#rest-api-documentation)
- [Testing and Quality Assurance](#testing-and-quality-assurance)
- [Performance and Optimization](#performance-and-optimization)
- [Troubleshooting](#troubleshooting)
- [Author](#author)

---

## Project Overview

Personal productivity tools require clear organization around deadlines, priorities, and completion progress without exposing private user data across accounts. TaskFlow solves this by pairing a responsive React interface with an Express REST API and MongoDB Atlas persistence layer built around strict single-owner task boundaries.

### Key Architectural Principles

- **Independent Personal Workspaces:** Each user registers and signs into their own private account. No admin roles, task sharing, or cross-user task assignment exist in the application.
- **MERN Stack Architecture:** React 19 + Vite frontend communicating over credentialed Axios HTTP requests with a modular Node.js, Express 5, and Mongoose 9 backend backed by MongoDB Atlas (`taskflow` database).
- **Backend-Enforced Task Privacy:** Client requests can never specify or override `userId`. Every task query, update, completion toggle, deletion, search, and statistic calculation derives ownership exclusively from the server-verified authenticated user (`req.user._id`).

---

## Application Features

### Authentication and Account Management
- **User Registration:** Validates name, unique email, and 15–128 character passwords with confirmation (`POST /api/auth/register`) without auto-logging in.
- **User Login:** Verifies Argon2id password hashes and issues an HTTP-only JWT cookie (`taskflow_token`) paired with a rotated CSRF cookie (`taskflow_csrf`).
- **Secure Logout:** Increments the user's `tokenVersion` in MongoDB to invalidate active sessions across tabs/devices and clears auth/CSRF cookies.
- **Session Restoration & Cross-Tab Sync:** Restores active sessions on load via `GET /api/auth/me` and synchronizes login/logout/account switches across open tabs using `BroadcastChannel` and window focus checks.
- **Protected & Public Routes:** Redirects unauthenticated visitors from workspace routes to `/login` (`ProtectedRoute`) and authenticated users away from `/login` and `/register` (`PublicRoute`).
- **Profile Management:** View account details, update display name, and update registered email (requiring current password verification and duplicate checks).
- **Change Password:** Verify current password, update to a new distinct 15–128 character Argon2id hash, increment `tokenVersion`, clear active cookies, and force re-authentication.

### Task Management
- **Create Tasks:** Add tasks with title (1–150 chars), optional description (up to 2,000 chars), priority (`low`, `medium`, `high`), and due date/time (`Asia/Kolkata` local input stored as UTC `Date`).
- **View Tasks & Details:** Browse personal task lists and inspect full timestamps, priority, status, and description in a dedicated task details modal.
- **Edit Tasks:** Partially update title, description, priority, or due date/time with form prefill and Zod validation.
- **Complete & Reopen Tasks:** Mark tasks completed (recording `completedAt`) or reopen them (`completedAt: null`) cleanly from task rows, cards, or detail views.
- **Delete Tasks:** Remove tasks permanently behind a confirmation dialog (`DeleteTaskDialog`).

### Task Organization & Discovery
- **Dedicated Views:** Routes for **All Tasks** (`/tasks`), **Today** (`/tasks/today`), **Upcoming** (`/tasks/upcoming`), **Pending** (`/tasks/pending`), **Completed** (`/tasks/completed`), and **Overdue** (`/tasks/overdue`).
- **Search:** Case-insensitive, regex-escaped partial matching across task title and description (`TaskSearch` & `GlobalSearch`).
- **Filtering:** Filter dynamically by completion/deadline status (`all`, `pending`, `completed`, `overdue`, `upcoming`), priority (`low`, `medium`, `high`), and `Asia/Kolkata` date ranges (`today`, `tomorrow`, `this-week`), with removable active filter chips.
- **Sorting & Pagination:** Sort by `newest`, `oldest`, `nearest`, `farthest`, or custom priority rank (`high` > `medium` > `low`), with configurable server-side pagination and URL query synchronization.
- **View Modes:** Switch between List and Grid task layouts (`TaskViewToggle`).

### Dashboard
- **Personalized Greeting:** Dynamic time-aware greeting header with current user name and today's focus count (`WelcomeHeader`).
- **Live Task Statistics:** Summary cards showing Total, Pending, Completed, Overdue, Upcoming, and High-Priority Pending counts (`StatsOverview`).
- **Completion Progress Chart:** Interactive Recharts donut chart displaying completion percentage (`TaskProgressChart`).
- **Today's Tasks, Upcoming Deadlines & Priority Breakdown:** Focused dashboard widgets with quick completion toggles, details access, and automatic boundary invalidation via `useTimeBoundarySync`.

### User Interface & Accessibility
- **Light & Dark Themes:** Persistent Indigo & White / Dark Navy theme system toggled from the navbar, auth pages, and profile settings (`ThemeContext`).
- **Responsive Layout:** Collapsible desktop sidebar, sticky top navbar, and slide-over mobile navigation drawer.
- **Feedback & States:** Skeleton loaders, empty-state prompts, Zod + React Hook Form field validation, confirmation dialogs, toast notifications (`react-hot-toast`), and a keyboard `"Skip to main content"` link targeting `<main id="main-content" tabIndex={-1}>`.

---

## Application Screenshots

The `screenshots/` directory is prepared for visual documentation. Screenshots will be captured and linked in **Phase 13.2**; placeholders are preserved below as HTML comments so no broken image links appear before assets are supplied.

<!-- Screenshot placeholder: screenshots/login.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/register.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/dashboard-light.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/dashboard-dark.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/all-tasks.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/create-task.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/edit-task.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/task-details.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/filters.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/grid-view.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/completed-tasks.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/profile.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/change-password.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/mobile-dashboard.png (Phase 13.2) -->
<!-- Screenshot placeholder: screenshots/mobile-tasks.png (Phase 13.2) -->

**Planned Screenshot Assets (to be added in `screenshots/`):**
`login.png`, `register.png`, `dashboard-light.png`, `dashboard-dark.png`, `all-tasks.png`, `create-task.png`, `edit-task.png`, `task-details.png`, `filters.png`, `grid-view.png`, `completed-tasks.png`, `profile.png`, `change-password.png`, `mobile-dashboard.png`, `mobile-tasks.png`.

---

## Technology Stack

### Frontend

| Technology | Purpose |
| :--- | :--- |
| React (`^19.3.1`) & React DOM | Component-based single-page application UI |
| Vite (`^8.4.4`) | Fast development server and production bundler with manual vendor chunking |
| React Router DOM (`^7.18.8`) | Client-side routing, protected/public route guards, and URL query sync |
| Tailwind CSS (`^4.3.5`) & `@tailwindcss/vite` | Utility-first styling, responsive design, and semantic light/dark tokens |
| TanStack Query (`^5.108.7`) | User-scoped server state caching, background invalidation, and request cancellation |
| Axios (`^1.22.0`) | Credentialed HTTP client with automatic CSRF attachment and normalized errors |
| React Hook Form (`^7.93.0`) & `@hookform/resolvers` | Performant form state management integrated with Zod schemas |
| Zod (`^4.6.7`) | Strict client-side form and input schema validation |
| Recharts (`^3.11.3`) | Task completion progress donut visualization on the dashboard |
| Lucide React (`^1.93.0`) & Motion (`^15.0.3`) | Consistent iconography and modal/drawer transitions |
| `date-fns` (`^4.4.0`) & `@date-fns/tz` (`^1.5.0`) | Timezone-aware date formatting and `Asia/Kolkata` conversions |
| `react-hot-toast` (`^2.6.1`) & `@fontsource-variable/inter` | Toast notifications and self-hosted Inter variable typography |

### Backend

| Technology | Purpose |
| :--- | :--- |
| Node.js (`v24.12.0` verified) | JavaScript ES Modules server runtime |
| Express.js (`^5.3.0`) | REST API routing, middleware pipeline, and centralized error handling |
| Zod (`^4.6.7`) | Strict request body, query, and parameter validation rejecting unknown fields |
| `dotenv` (`^18.0.10`) | Environment variable loading prior to server and database initialization |
| `cookie-parser` (`^1.4.7`) | Parsing HTTP-only authentication and CSRF cookies |

### Database

| Technology | Purpose |
| :--- | :--- |
| MongoDB Atlas | Managed cloud document database (`taskflow` database) |
| Mongoose (`^9.13.6`) | Schema definitions, field validation, compound indexes, and aggregation pipelines |

### Authentication and Security

| Technology | Purpose |
| :--- | :--- |
| Argon2 (`^0.45.3`, Argon2id) | Memory-hard password hashing with random salts |
| JSON Web Token (`^9.0.3`, HS256) | Signed authentication tokens delivered strictly inside HTTP-only cookies |
| Custom HMAC CSRF Middleware (`crypto`) | Session-bound double-submit signed CSRF protection (`taskflow_csrf` + `X-CSRF-Token`) |
| Helmet (`^9.0.0`) & `x-powered-by` disabled | Security HTTP response headers |
| CORS (`^2.8.6`) | Origin allowlist from `CLIENT_URL` with `credentials: true` |
| Express Rate Limit (`^8.7.6`) | General API, login failure, and password verification rate limiting |

### Testing and Development Tools

| Technology | Purpose |
| :--- | :--- |
| Vitest (`^5.1.2`) | Backend unit and HTTP integration test runner |
| Supertest (`^7.3.2`) | Express API HTTP request, cookie, header, and status assertions |
| `mongodb-memory-server` (`^12.0.0`) | Isolated in-memory MongoDB instances for deterministic backend tests |
| Node Test Runner (`node --test`) | Frontend unit and service integration test execution |
| ESLint (`^10.17.0`) | Frontend static code analysis and React Hooks lint rules |
| Nodemon (`^3.1.14`) | Automatic backend restart during local development |

---

## System Architecture

```mermaid
flowchart LR
    U["User Browser"] --> R["React 19 Frontend (Vite :5173)"]
    R --> A["Axios API Client (withCredentials + X-CSRF-Token)"]
    A --> E["Express REST API (:5000)"]
    E --> M["Security Middleware (Helmet, CORS, Rate Limit, protect, verifyCsrf, Zod validate)"]
    M --> C["Controllers (authController, taskController, userController)"]
    C --> D["Mongoose Models (User, Task)"]
    D --> DB[("MongoDB Atlas (taskflow)")]
```

### Request and Response Lifecycle

1. **Client Action & Query Layer:** React UI triggers TanStack Query hooks or mutations, which call Axios service modules configured with `withCredentials: true`.
2. **Automatic CSRF Attachment:** For state-changing requests (`POST`, `PUT`, `PATCH`, `DELETE`), the Axios interceptor automatically fetches/caches an HMAC-signed token from `GET /api/auth/csrf-token` and sends it in the `X-CSRF-Token` header alongside the HTTP-only `taskflow_csrf` cookie.
3. **Express Middleware Pipeline:** Requests pass through Helmet, CORS origin verification, JSON/URL-encoded parsers (`100kb` limit), `cookie-parser`, `/api` rate limiting, `protect` (for private routes), `verifyCsrf` (for mutations), and strict Zod validation.
4. **Owner-Scoped Database Execution:** Controllers execute queries against Mongoose models using `req.user._id` derived from the verified JWT + MongoDB `tokenVersion` check, formatting responses uniformly via `ApiResponse` / `ApiError` and `errorMiddleware`.

---

## Project Structure

```text
TaskFlow/
├── .gitignore                        # Ignores node_modules, real .env files, dist, coverage, and logs
├── README.md                         # Project documentation
├── backend/
│   ├── .env.example                  # Backend environment variable template
│   ├── package.json                  # Backend scripts and ES Module dependencies
│   ├── vitest.config.js              # Vitest globalSetup and test timeouts
│   ├── src/
│   │   ├── app.js                    # Express app setup, security middleware, and /api routes
│   │   ├── server.js                 # Database bootstrap and graceful HTTP/Mongo shutdown
│   │   ├── config/
│   │   │   ├── cors.js               # Credentialed CORS allowlist configuration
│   │   │   └── db.js                 # MongoDB Atlas connection and error sanitization
│   │   ├── controllers/
│   │   │   ├── authController.js     # Register, login, getMe, and logout handlers
│   │   │   ├── taskController.js     # Owner-scoped task CRUD, stats, complete, and reopen
│   │   │   └── userController.js     # Profile retrieval, profile update, and password change
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js     # JWT cookie + live tokenVersion verification (req.user)
│   │   │   ├── csrfMiddleware.js     # Session-bound HMAC CSRF issuance and verification
│   │   │   ├── errorMiddleware.js    # Centralized non-leaking HTTP error formatter
│   │   │   ├── notFound.js           # 404 handler for undefined routes
│   │   │   ├── rateLimiter.js        # General API, auth login, and password verification limiters
│   │   │   └── validate.js           # Strict Zod request body/query/params validator
│   │   ├── models/
│   │   │   ├── Task.js               # Task schema with immutable userId and compound indexes
│   │   │   └── User.js               # User schema with unique email and tokenVersion
│   │   ├── routes/
│   │   │   ├── authRoutes.js         # /api/auth endpoints
│   │   │   ├── taskRoutes.js         # /api/tasks endpoints
│   │   │   └── userRoutes.js         # /api/users endpoints
│   │   ├── utils/                    # ApiError, ApiResponse, Argon2id password, JWT, cookies, IST date helpers
│   │   └── validators/               # Zod schemas for auth, tasks, and user profile/password
│   └── tests/                        # globalSetup.js and 7 Vitest unit/integration suites (102 tests)
├── frontend/
│   ├── .env.example                  # Frontend VITE_API_URL template
│   ├── eslint.config.js              # ESLint configuration
│   ├── index.html                    # SPA root HTML entry
│   ├── package.json                  # Frontend scripts and dependencies
│   ├── vite.config.js                # Vite React + Tailwind CSS + manual vendor chunking
│   ├── public/                       # Static favicon assets
│   ├── src/
│   │   ├── App.jsx                   # QueryClient, ThemeProvider, AuthProvider, TaskUiProvider, Toaster
│   │   ├── main.jsx                  # React entry mount and Inter font initialization
│   │   ├── components/               # auth/, common/, dashboard/, layout/, profile/, tasks/, ui/
│   │   ├── context/                  # AuthContext, ThemeContext, TaskUiContext
│   │   ├── hooks/                    # useAuth, useTasks, useTaskStats, useTaskMutations, useProfile, etc.
│   │   ├── layouts/                  # AuthLayout and DashboardLayout (with skip-to-content link)
│   │   ├── pages/                    # Login, Register, Dashboard, Task category pages, Profile, NotFound
│   │   ├── routes/                   # AppRoutes (lazy-loaded), ProtectedRoute, PublicRoute
│   │   ├── services/                 # api.js, csrfService.js, authService.js, taskService.js, profileService.js
│   │   ├── styles/                   # Semantic CSS design tokens (theme.css)
│   │   ├── utils/                    # Date IST/UTC conversions, filter builders, query keys, error helpers
│   │   └── validators/               # Client Zod schemas matching backend rules
│   └── tests/                        # 7 Node automated unit/integration test suites (52 tests)
├── docs/
│   ├── API_REFERENCE.md              # Full REST API contracts and payload specifications
│   ├── ASSIGNMENT_COMPLIANCE.md      # Requirement-to-implementation compliance matrix
│   ├── FINAL_TEST_REPORT.md          # Phase 12 verification, bundle metrics, and clean-install report
│   └── FRONTEND_INTEGRATION_PLAN.md  # Full-stack integration architecture notes
└── screenshots/                      # Screenshot asset directory (to be populated in Phase 13.2)
```

---

## Database Design

### `users` Collection (`backend/src/models/User.js`)

| Field | Data Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `_id` | `ObjectId` | Auto | Primary user identifier generated by MongoDB |
| `name` | `String` | Yes | Trimmed display name (2–100 characters) |
| `email` | `String` | Yes | Lowercase trimmed unique email (unique index, max 254 characters) |
| `passwordHash` | `String` | Yes | Argon2id password hash; `select: false` and stripped in `toJSON` / `toObject` |
| `tokenVersion` | `Number` | No | Session version counter (default `0`, min `0`) incremented on logout/password change |
| `createdAt` | `Date` | Auto | Account creation timestamp (`timestamps: true`) |
| `updatedAt` | `Date` | Auto | Last profile/security update timestamp (`timestamps: true`) |

### `tasks` Collection (`backend/src/models/Task.js`)

| Field | Data Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `_id` | `ObjectId` | Auto | Primary task identifier generated by MongoDB |
| `userId` | `ObjectId` (`ref: 'User'`) | Yes | **Immutable** owner reference establishing strict single-user task ownership |
| `title` | `String` | Yes | Trimmed task title (1–150 characters) |
| `description` | `String` | No | Trimmed task description (default `""`, max 2,000 characters) |
| `priority` | `String` | Yes | Enum: `low`, `medium`, `high` (default `medium`, lowercase) |
| `dueDate` | `Date` | Yes | Valid UTC `Date` supporting both future and overdue deadlines |
| `isCompleted` | `Boolean` | No | Completion flag (`false` for pending, `true` for completed; default `false`) |
| `completedAt` | `Date` | No | UTC completion timestamp (set on completion, `null` when pending or reopened) |
| `createdAt` | `Date` | Auto | Task creation timestamp (`timestamps: true`) |
| `updatedAt` | `Date` | Auto | Last task modification timestamp (`timestamps: true`) |

### Relationships, Dynamic Status & Indexes

- **One-to-Many Ownership:** Each `User` owns zero or more `Task` documents through `Task.userId`, which is marked `immutable: true` at the Mongoose schema level.
- **No Plaintext Passwords:** Passwords are hashed via Argon2id before storage (`passwordHash`), excluded from default Mongoose selections, and removed from JSON serialization transforms.
- **Dynamic Overdue & Upcoming Status:** Overdue (`isCompleted === false && dueDate < now`) and Upcoming (`isCompleted === false && now <= dueDate <= now + 7 days`) states are computed dynamically rather than persisted redundantly.
- **Compound Indexes on `tasks`:**
  - `{ userId: 1, dueDate: 1 }` — accelerates per-user deadline sorting and date-range filtering.
  - `{ userId: 1, isCompleted: 1, dueDate: 1 }` — optimizes pending/completed/overdue/upcoming queries and dashboard aggregations.
  - `{ userId: 1, priority: 1 }` — supports per-user priority filtering and statistics.

```mermaid
erDiagram
    USERS ||--o{ TASKS : owns
    USERS {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        number tokenVersion
        date createdAt
        date updatedAt
    }
    TASKS {
        ObjectId _id PK
        ObjectId userId FK
        string title
        string description
        string priority
        date dueDate
        boolean isCompleted
        date completedAt
        date createdAt
        date updatedAt
    }
```

---

## Authentication and Task Privacy

Strict per-user privacy is the core security guarantee of TaskFlow and is enforced on the backend across every layer.

### Security Lifecycle

1. **Registration & Password Hashing:** Passwords (minimum 15 characters, untrimmed) are hashed with **Argon2id** (`memoryCost: 19456`, `timeCost: 2`, `parallelism: 1`) using automatically generated random salts. Strict Zod validation rejects injected fields such as `_id`, `userId`, `role`, `isAdmin`, `passwordHash`, or `tokenVersion`.
2. **JWT & HTTP-Only Cookies:** On login, the server signs an HS256 JWT (`sub: userId`, `tokenVersion`, issuer `taskflow-api`, audience `taskflow-client`) and stores it in an HTTP-only, `SameSite=Lax` cookie (`taskflow_token`). JWTs are never returned in JSON bodies or stored in `localStorage`/`sessionStorage`.
3. **Session-Bound CSRF Protection:** `GET /api/auth/csrf-token` issues a random nonce signed with HMAC-SHA256 bound to the active auth cookie fingerprint (`anon` before login, rotated on login), storing it in `taskflow_csrf` (`httpOnly: true`) and returning the header token (`X-CSRF-Token`) required on every `POST`, `PATCH`, and `DELETE` route.
4. **Authoritative Identity Lookup:** The `protect` middleware verifies the JWT signature and queries MongoDB for the user's current `tokenVersion`. Only if `user.tokenVersion === decoded.tokenVersion` does it attach `req.user` (`req.user._id`). Any `userId`, `owner`, or `X-User-Id` sent by the client is ignored or rejected with `422`.
5. **Owner-Scoped Task Queries & Non-Disclosure:**
   - Task creation sets `userId: req.user._id` exclusively on the server.
   - List queries (`GET /api/tasks`), search, pagination, and dashboard statistics (`GET /api/tasks/stats`) always filter by `{ userId: req.user._id }`.
   - Individual task reads, updates, completion toggles, and deletions match **both** `_id` and `userId` so another user's task cannot be accessed or distinguished from a missing task (both return HTTP `404`):

```js
// Representative owner-scoped query in backend/src/controllers/taskController.js
const task = await Task.findOneAndUpdate(
  { _id: taskId, userId: req.user._id },
  { $set: updates },
  { returnDocument: 'after', runValidators: true, upsert: false }
);

if (!task) {
  throw new ApiError(404, 'Task not found');
}
```

6. **Session Invalidation & Client Cache Clearing:** Logging out (`POST /api/auth/logout`) or changing password (`PATCH /api/users/change-password`) atomically increments `tokenVersion` in MongoDB (immediately rejecting any replayed cookies with `401`) and clears cookies. On the frontend, `clearApplicationQueryCache()` purges TanStack Query caches on logout, expiry, and account switches so one user's cached tasks never appear in another user's session.

### Privacy Verification Matrix (Observed Test Outcomes)

| Scenario | Backend Enforcement | HTTP Status | Outcome |
| :--- | :--- | :---: | :--- |
| User A views/edits/completes/reopens/deletes User A's task | Matches `{ _id: taskId, userId: userA._id }` | `200` | Succeeds cleanly for task owner |
| User A requests User B's task (`GET /api/tasks/:id`) | `{ _id: taskBId, userId: userA._id }` returns `null` | `404` | Returns `"Task not found"` without disclosing existence |
| User B edits/completes/reopens User A's task (`PATCH`) | Owner-scoped `findOneAndUpdate` matches zero docs | `404` | Task in MongoDB remains completely unchanged |
| User B deletes User A's task (`DELETE /api/tasks/:id`) | Owner-scoped `findOneAndDelete` matches zero docs | `404` | User A's task remains intact in MongoDB |
| Unauthenticated user calls any `/api/tasks/*` or `/api/users/*` | `protect` rejects missing/invalid/expired cookie | `401` | Access denied prior to controller execution |
| Client supplies `userId` in `POST /api/tasks` or `PATCH /api/tasks/:id` | Zod `.strict()` rejects non-allowlisted fields | `422` | Ownership transfer/spoofing blocked; `userId` immutable |
| Client sends spoofed `X-User-Id` header on `GET /api/tasks` | Controller uses `req.user._id` exclusively | `200` | Returns only the authenticated user's own tasks |

---

## Installation and Local Setup

### A. Prerequisites

Verified local runtime versions used during final Phase 12 testing:
- **Node.js:** `v24.12.0` (verified test environment)
- **npm:** `11.6.2` (verified test environment)
- **MongoDB:** MongoDB Atlas cluster (or a reachable MongoDB connection URI)
- **Git:** For cloning the repository

### B. Clone Repository

```bash
git clone <your-repository-url>
cd TaskFlow
```

### C. Backend Installation

```bash
cd backend
npm ci
```

### D. Frontend Installation

Open a second terminal window or navigate to `frontend/`:

```bash
cd frontend
npm install
```

> **Note:** Use `npm install` for the frontend rather than `npm ci`. As documented in [`docs/FINAL_TEST_REPORT.md`](docs/FINAL_TEST_REPORT.md), npm `11.6.2` flags an optional peer dependency (`peerOptional`) conflict on `ajv` between `eslint` (`ajv@^6.14.0`) and `@hookform/resolvers` (`ajv@^8.12.0`) during `npm ci`, whereas `npm install` resolves cleanly with 0 vulnerabilities.

---

## Environment Variables

Do **not** commit real `.env` files to version control (`.gitignore` already excludes `.env` and `.env.*`). Create local `.env` files from the provided templates:

```bash
# Inside backend/
cp .env.example .env

# Inside frontend/
cp .env.example .env
```

### Backend (`backend/.env.example`)

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=
# Optional: explicitly override database name (defaults to URI path or "taskflow")
MONGODB_DB_NAME=taskflow
JWT_SECRET=
JWT_EXPIRES_IN=1h
# Optional: dedicated 32+ char CSRF signing secret.
# If omitted, a purpose-separated key is derived from JWT_SECRET via HMAC-SHA256.
CSRF_SECRET=
CLIENT_URL=http://localhost:5173
```

### Frontend (`frontend/.env.example`)

```env
VITE_API_URL=http://localhost:5000/api
```

### Variable Reference

| File | Variable | Required | Description |
| :--- | :--- | :---: | :--- |
| `backend/.env` | `PORT` | Yes | Port for the Express server (default `5000`) |
| `backend/.env` | `NODE_ENV` | Yes | Environment mode (`development`, `production`, or `test`) |
| `backend/.env` | `MONGODB_URI` | Yes | MongoDB Atlas SRV connection string (`mongodb+srv://...`) |
| `backend/.env` | `MONGODB_DB_NAME` | No | Explicit database name (`taskflow` recommended) |
| `backend/.env` | `JWT_SECRET` | Yes | Random secret string (minimum 32 chars, no placeholder words) |
| `backend/.env` | `JWT_EXPIRES_IN` | Yes | Token and cookie lifetime (e.g., `1h`) |
| `backend/.env` | `CSRF_SECRET` | No | Optional 32+ char secret for HMAC CSRF tokens |
| `backend/.env` | `CLIENT_URL` | Yes | Allowed frontend CORS origin (`http://localhost:5173`) |
| `frontend/.env` | `VITE_API_URL` | Yes | Base API URL including `/api` (`http://localhost:5000/api`) |

### MongoDB Atlas & JWT Setup Checklist

1. **Create Cluster:** Sign in to MongoDB Atlas and create a cluster (for example `TaskFlowCluster`).
2. **Create Database User:** Under *Database Access*, create a user with read/write privileges and store its credentials safely (do not hardcode them in source files).
3. **Configure Network Access:** Under *Network Access*, allow your current IP address (or trusted development CIDR).
4. **Select `taskflow` Database:** Copy the Node.js SRV connection string into `MONGODB_URI` inside `backend/.env`, include `/taskflow` in the URI path, and keep `MONGODB_DB_NAME=taskflow`.
5. **Generate `JWT_SECRET`:** Run the following command to generate a cryptographically random 64-character hex secret:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Running the Application

Run the backend and frontend servers in **two separate terminals**:

### Terminal 1 — Backend API (`http://localhost:5000`)

```bash
cd backend
npm run dev
```

Expected startup output:
```text
MongoDB Connected Successfully
Database Name: taskflow
TaskFlow API running on port 5000
```

Verify database health at `http://localhost:5000/api/health`:
```json
{
  "success": true,
  "message": "TaskFlow API is running successfully",
  "database": "Connected"
}
```

### Terminal 2 — Frontend Client (`http://localhost:5173`)

```bash
cd frontend
npm run dev -- --port 5173 --strictPort
```

Open `http://localhost:5173` in your browser, click **Create an account** (`/register`) to register a personal user account (minimum 15-character password), then sign in via `/login` to access your Dashboard, Task Views, and Profile settings.

---

## REST API Documentation

All state-changing endpoints (`POST`, `PATCH`, `DELETE`) require a valid `X-CSRF-Token` header obtained from `GET /api/auth/csrf-token` paired with the HTTP-only `taskflow_csrf` cookie. For complete request/response schemas and error payloads, see [`docs/API_REFERENCE.md`](docs/API_REFERENCE.md).

### Health

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Verifies Express server status and MongoDB connectivity (`200` / `503`) |

### Authentication

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/csrf-token` | Public | Issues signed HTTP-only CSRF cookie and returns `csrfToken` |
| `POST` | `/api/auth/register` | Public + CSRF | Registers a new user account (`201`, no auto-login) |
| `POST` | `/api/auth/login` | Public + CSRF | Verifies credentials, sets HTTP-only JWT cookie, rotates CSRF (`429` after 10 failures) |
| `GET` | `/api/auth/me` | Required (`protect`) | Returns authenticated user's allowlisted session data |
| `POST` | `/api/auth/logout` | Required + CSRF | Increments `tokenVersion` and clears authentication/CSRF cookies |

### Task Management & Dashboard Statistics

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/tasks` | Required + CSRF | Creates a new task owned by `req.user._id` |
| `GET` | `/api/tasks` | Required (`protect`) | Lists personal tasks with search, filters, sorting, and pagination |
| `GET` | `/api/tasks/stats` | Required (`protect`) | Returns user-scoped totals, pending, completed, overdue, upcoming, high-priority pending, and completion percentage |
| `GET` | `/api/tasks/:id` | Required (`protect`) | Retrieves a single personal task (`404` if missing or owned by another user) |
| `PATCH` | `/api/tasks/:id` | Required + CSRF | Partially updates allowlisted task fields (`title`, `description`, `priority`, `dueDate`) |
| `PATCH` | `/api/tasks/:id/complete` | Required + CSRF | Marks personal task complete and sets `completedAt` |
| `PATCH` | `/api/tasks/:id/reopen` | Required + CSRF | Reopens personal task (`isCompleted: false`, `completedAt: null`) |
| `DELETE` | `/api/tasks/:id` | Required + CSRF | Permanently deletes a personal task |

#### Supported `GET /api/tasks` Query Parameters

| Parameter | Allowed Values / Rules | Default | Behavior |
| :--- | :--- | :--- | :--- |
| `search` | Trimmed string (max `100` chars) | — | Case-insensitive regex-escaped match across `title` and `description` |
| `status` | `all`, `pending`, `completed`, `overdue`, `upcoming` | `all` | Filters completion state or dynamic deadline windows |
| `priority` | `low`, `medium`, `high` | — | Filters by task priority |
| `due` | `today`, `tomorrow`, `this-week` | — | `Asia/Kolkata` timezone-aware inclusive/exclusive boundaries (`this-week` = Mon–Sun) |
| `sort` | `newest`, `oldest`, `nearest`, `farthest`, `priority` | `newest` | Orders results (`priority` ranks `high` > `medium` > `low`) |
| `page` | Integer `>= 1` | `1` | Paginated page number (applied after sorting) |
| `limit` | Integer `1` to `100` | `10` | Page size limit |

### User Profile & Password Management

| Method | Endpoint | Authentication | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/users/profile` | Required (`protect`) | Retrieves allowlisted profile (`id`, `name`, `email`, `createdAt`, `updatedAt`) |
| `PATCH` | `/api/users/profile` | Required + CSRF | Updates `name` and/or `email` (email change requires `currentPassword`; rate-limited) |
| `PATCH` | `/api/users/change-password` | Required + CSRF | Verifies `currentPassword`, hashes new password, increments `tokenVersion`, clears cookies |

---

## Testing and Quality Assurance

All automated test results below are recorded in [`docs/FINAL_TEST_REPORT.md`](docs/FINAL_TEST_REPORT.md) and [`docs/ASSIGNMENT_COMPLIANCE.md`](docs/ASSIGNMENT_COMPLIANCE.md).

### Automated Test Results Summary

| Test Suite / Check | Passed | Total | Scope |
| :--- | :---: | :---: | :--- |
| Backend — Models (`tests/models.test.js`) | 22 | 22 | User & Task schema validation, immutability, defaults |
| Backend — Middleware (`tests/middleware.test.js`) | 23 | 23 | Helmet, CORS, rate limiting, CSRF, error formatting |
| Backend — Authentication (`tests/auth.test.js`) | 15 | 15 | Register, login, `/me`, logout `tokenVersion`, rate limits |
| Backend — Task CRUD (`tests/task.test.js`) | 14 | 14 | Create, list, get by ID, partial update, complete/reopen, delete |
| Backend — Privacy (`tests/privacy.test.js`) | 8 | 8 | Cross-user `404`, spoof rejection, CSRF, 3-user isolation |
| Backend — Filters & Stats (`tests/filters.test.js`) | 10 | 10 | Search, status/priority/IST date filters, sort, pagination, stats |
| Backend — Profile (`tests/profile.test.js`) | 10 | 10 | Profile fetch/update, email change password check, session invalidation |
| **Backend Total (`npx vitest run`)** | **102** | **102** | **7 test files passed in isolated `mongodb-memory-server`** |
| **Frontend Total (`node --test`)** | **52** | **52** | **7 unit & service-integration suites (CSRF, auth, tasks, filters, profile)** |
| **Combined Automated Tests** | **154** | **154** | **0 failed, 0 skipped** |

### Commands to Run Verification Locally

```bash
# Backend automated test suite (uses isolated mongodb-memory-server; safe for Atlas data)
cd backend
npx vitest run

# Frontend ESLint, production build, and automated tests
cd frontend
npm run lint
npm run build
node --test tests/taskFilterUtils.test.js tests/profileSchemas.test.js tests/apiClient.test.js tests/authIntegration.test.js tests/taskIntegration.test.js tests/dashboardAndDiscovery.test.js tests/profileIntegration.test.js
```

### Testing Architecture & Scope Notes

- **Isolated MongoDB Testing:** Backend suites spin up `mongodb-memory-server` instances in memory so tests never touch your Atlas database. On a fresh installation, [`backend/tests/globalSetup.js`](backend/tests/globalSetup.js) downloads the MongoDB binary once before test workers start, avoiding concurrent multi-worker download timeouts.
- **API Integration vs. Live Browser Testing:** Backend suites verify HTTP API endpoints, cookies, CSRF headers, database isolation, and multi-user privacy via Supertest; frontend tests verify client validation, query-key isolation, CSRF retry rules, and state controllers via `node --test` and mocked HTTP adapters.
- **Current Verification Boundary:** As honestly noted in [`docs/FINAL_TEST_REPORT.md`](docs/FINAL_TEST_REPORT.md), automated headless browser UI rendering, cross-browser visual verification, and automated DOM accessibility (AXE) scans were **not executed** in this environment due to Chrome DevTools MCP (`DevToolsActivePort`) and Playwright unavailability; a manual reviewer checklist is included in that report.

---

## Performance and Optimization

Measured frontend production optimizations verified via `npm run build` (`frontend/vite.config.js`):

- **Route-Based Lazy Loading & Code Splitting:** Split layouts (`AuthLayout`, `DashboardLayout`) and page bundles (`Dashboard`, `AllTasks`, category views, `Profile`) alongside dedicated vendor chunks (`react-vendor`, `charts-vendor`, `motion-vendor`, `forms-vendor`, `query-vendor`) using `build.rolldownOptions.output.codeSplitting.groups`.
- **Deferred Chart & Modal Loading:** Lazy-loaded `TaskProgressChart` (`recharts`), `TaskModal`, and `TaskDetailsModal` behind `React.lazy` and `Suspense`.
- **Measured Bundle Impact (Before -> After):**
  - Entry JS bundle (`dist/assets/index-*.js`): **`739.78 kB`** (`237.70 kB` gzip, 1 chunk warning) -> **`55.70 kB`** (`18.51 kB` gzip, **0 warnings**)
  - Dashboard route JS (`Dashboard-*.js`): **`346.04 kB`** (`101.89 kB` gzip) -> **`22.42 kB`** (`5.75 kB` gzip)
- **Runtime Data Efficiency:** TanStack Query caches responses per authenticated user ID (`taskQueryKeys`, `profileQueryKeys`), supports `AbortSignal` request cancellation, and pairs with MongoDB compound indexes and server-side pagination (`GET /api/tasks?page=...&limit=...`).

---

## Troubleshooting

- **MongoDB Authentication Failure:** Verify username/password in `MONGODB_URI` inside `backend/.env` match your Atlas Database User (URL-encode special characters in passwords). Startup errors intentionally sanitize connection strings so secrets are never printed.
- **MongoDB Atlas IP Access Errors:** In Atlas *Network Access*, confirm your current public IP address is whitelisted; otherwise `connectDB()` fails after `serverSelectionTimeoutMS: 10000` with `Database network connectivity failure or connection timeout`.
- **Incorrect Database Name (`test` instead of `taskflow`):** Ensure `MONGODB_URI` includes `/taskflow` before `?` query parameters and `MONGODB_DB_NAME=taskflow` is set in `backend/.env`.
- **Missing or Invalid Environment Variables:** Ensure `backend/.env` defines `MONGODB_URI` and a `JWT_SECRET` at least 32 characters long (without placeholder keywords), and `frontend/.env` defines `VITE_API_URL=http://localhost:5000/api`.
- **Port Already in Use (`5000` or `5173`):** Check for existing processes occupying port `5000` or `5173` (on Windows PowerShell: `Get-NetTCPConnection -LocalPort 5000,5173 -State Listen`) and stop stale dev servers before restarting.
- **Existing Vite Development Process Locking Strict Port:** Using `npm run dev -- --port 5173 --strictPort` fails cleanly instead of silently switching to `:5174`, which would break CORS origin matching against `CLIENT_URL`. Stop any older Vite instance running on `:5173`.
- **CORS Configuration Mismatch:** `CLIENT_URL` in `backend/.env` must match the exact browser origin (`http://localhost:5173`, avoiding `127.0.0.1` vs `localhost` mismatches) so HTTP-only cookies and credentials are accepted.
- **First-Time MongoDB Test Binary Download:** The initial `npx vitest run` on a fresh machine downloads `~882 MB` for `mongodb-memory-server` once via `backend/tests/globalSetup.js`. Ensure active internet access for the first run; subsequent runs reuse the local cache in ~7 seconds.
- **Frontend `npm ci` Dependency Conflict:** Use `npm install` in `frontend/` instead of `npm ci` due to the npm 11 `peerOptional` resolution conflict on `ajv` between `eslint` and `@hookform/resolvers`.

---

## Author

- **Author:** Aryan Sawant
- **Project:** TaskFlow
- **Assignment:** GetFly Technologies React.js Internship Assignment
