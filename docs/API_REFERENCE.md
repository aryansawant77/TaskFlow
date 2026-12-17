# TaskFlow Backend API Reference & Frontend Integration Guide

**Base URL (Development):** `http://localhost:5000`  
**Allowed Frontend Origin (CORS):** `http://localhost:5173` (`CLIENT_URL`)  
**Request Body Limit:** `100kb` (JSON and URL-encoded)  
**Default Date/Filter Timezone:** `Asia/Kolkata` (dates stored in MongoDB as UTC)

---

## 1. Global Conventions, Cookies & Error Formats

### Authentication & Cookies
- **Auth Cookie (`taskflow_token`):** Set by `POST /api/auth/login` with `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, host-only (`secure: true` in production, `false` on localhost HTTP). Max-age matches `JWT_EXPIRES_IN` (default `1h`).
- **CSRF Cookie (`taskflow_csrf`):** Set by `GET /api/auth/csrf-token` and rotated on `POST /api/auth/login` with `httpOnly: true`, `sameSite: 'lax'`, `path: '/'`, host-only.
- **JWT Storage Rule:** JWTs are never returned in JSON responses and must **never** be stored in `localStorage` or `sessionStorage`.

### Standard Error Response Structure
```json
{
  "success": false,
  "message": "Error summary message"
}
```
When field-level validation errors are present (HTTP `422`):
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Please provide a valid email address"
    }
  ]
}
```

### Global Rate Limits
- **General API Limiter (`/api/*`, excluding `/api/health`):** `300` requests / `15` minutes per IP -> HTTP `429`.
- **Login Rate Limiter (`POST /api/auth/login`):** `10` failed attempts / `15` minutes per IP (`skipSuccessfulRequests: true`) -> HTTP `429`.
- **Password Verification Limiter (`PATCH /api/users/profile`, `PATCH /api/users/change-password`):** `10` failed attempts / `15` minutes per authenticated user (`skipSuccessfulRequests: true`) -> HTTP `429`.

---

## 2. Health Endpoint

### Health Check
- **Method & Path:** `GET /api/health`
- **Purpose:** Verify API availability and MongoDB Atlas connection state (exempt from general API rate limiting).
- **Authentication:** None
- **CSRF:** None
- **Required Headers:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "TaskFlow API is running successfully",
    "database": "Connected"
  }
  ```
- **Error Response (`503 Service Unavailable`):**
  ```json
  {
    "success": false,
    "message": "Database connection unavailable",
    "database": "Disconnected"
  }
  ```

---

## 3. Authentication Endpoints (`/api/auth`)

### 3.1 Issue CSRF Token
- **Method & Path:** `GET /api/auth/csrf-token`
- **Purpose:** Issue a signed `taskflow_csrf` cookie bound to the current session (pre-login `'anon'` or authenticated `taskflow_token`) and return `csrfToken` for the `X-CSRF-Token` header.
- **Authentication:** Optional (works both pre-login and post-login)
- **CSRF:** Not required
- **Required Headers:** None (send cookies via `withCredentials: true`)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "CSRF token issued successfully",
    "data": {
      "csrfToken": "<signed_csrf_token_string>"
    }
  }
  ```

### 3.2 Register User
- **Method & Path:** `POST /api/auth/register`
- **Purpose:** Create a new personal TaskFlow account (does not auto-login).
- **Authentication:** None
- **CSRF:** Required (`X-CSRF-Token` header + `taskflow_csrf` cookie)
- **Required Headers:** `Content-Type: application/json`, `X-CSRF-Token: <csrfToken>`
- **Request Body (strict — extra fields rejected):**
  - `name` *(required, string)*: trimmed, `2–100` characters
  - `email` *(required, string)*: trimmed, lowercased, valid email, max `254` characters
  - `password` *(required, string)*: `15–128` characters (not trimmed)
  - `confirmPassword` *(required, string)*: must match `password`
  ```json
  {
    "name": "Example User",
    "email": "user@example.com",
    "password": "ExampleOnlyPassword123!",
    "confirmPassword": "ExampleOnlyPassword123!"
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "user": {
        "id": "6650a1b2c3d4e5f6a7b8c9d0",
        "name": "Example User",
        "email": "user@example.com"
      }
    }
  }
  ```
- **Error Responses:** `403` (missing/invalid CSRF), `409` (`"Email already registered"`), `422` (validation failed), `429` (rate limit).

### 3.3 Login User
- **Method & Path:** `POST /api/auth/login`
- **Purpose:** Authenticate credentials, set HTTP-only `taskflow_token` cookie, and rotate `taskflow_csrf` cookie.
- **Authentication:** None
- **CSRF:** Required (`X-CSRF-Token` header + pre-login `taskflow_csrf` cookie)
- **Required Headers:** `Content-Type: application/json`, `X-CSRF-Token: <csrfToken>`
- **Request Body (strict):**
  - `email` *(required, string)*: trimmed, lowercased, valid email, max `254` characters
  - `password` *(required, string)*: non-empty, max `128` characters (not trimmed)
  ```json
  {
    "email": "user@example.com",
    "password": "ExampleOnlyPassword123!"
  }
  ```
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Login successful",
    "data": {
      "user": {
        "id": "6650a1b2c3d4e5f6a7b8c9d0",
        "name": "Example User",
        "email": "user@example.com"
      }
    }
  }
  ```
- **Error Responses:** `401` (`"Invalid email or password"`), `403` (CSRF), `422` (validation), `429` (10 failed attempts / 15m).

### 3.4 Get Current Authenticated User
- **Method & Path:** `GET /api/auth/me`
- **Purpose:** Restore/verify current authenticated session and return safe allowlisted user fields.
- **Authentication:** Required (`taskflow_token` cookie)
- **CSRF:** Not required
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Authenticated user retrieved successfully",
    "data": {
      "user": {
        "id": "6650a1b2c3d4e5f6a7b8c9d0",
        "name": "Example User",
        "email": "user@example.com",
        "createdAt": "2026-12-16T10:00:00.000Z"
      }
    }
  }
  ```
- **Error Responses:** `401` (missing/invalid/expired JWT or invalidated `tokenVersion`).

### 3.5 Logout User
- **Method & Path:** `POST /api/auth/logout`
- **Purpose:** Atomically increment `tokenVersion` (invalidating all active devices), and clear `taskflow_token` and `taskflow_csrf` cookies.
- **Authentication:** Required (`taskflow_token` cookie)
- **CSRF:** Required (`X-CSRF-Token` header + session-bound `taskflow_csrf` cookie)
- **Required Headers:** `X-CSRF-Token: <csrfToken>`
- **Request Body:** None
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Logout successful"
  }
  ```
- **Error Responses:** `401` (unauthenticated), `403` (missing/invalid CSRF).

---

## 4. Task Endpoints (`/api/tasks`)

All `/api/tasks` endpoints require `taskflow_token` authentication and enforce strict `req.user._id` ownership.

### 4.1 Create Task
- **Method & Path:** `POST /api/tasks`
- **Purpose:** Create a new task owned by the authenticated user.
- **Authentication:** Required | **CSRF:** Required
- **Required Headers:** `Content-Type: application/json`, `X-CSRF-Token: <csrfToken>`
- **Request Body (strict — rejects `_id`, `userId`, `owner`, `createdBy`, `isCompleted`, `completedAt`, timestamps, `__v`):**
  - `title` *(required, string)*: trimmed, `1–150` chars
  - `description` *(optional, string, default `""`)*: trimmed, max `2000` chars
  - `priority` *(optional, enum, default `"medium"`)*: `"low" | "medium" | "high"`
  - `dueDate` *(required, ISO 8601 date-time string with `Z` or timezone offset)*: converted to `Date`; past dates allowed
  ```json
  {
    "title": "Submit Weekly Progress Report",
    "description": "Summarize completed sprint items",
    "priority": "high",
    "dueDate": "2026-12-25T18:00:00+05:30"
  }
  ```
- **Success Response (`201 Created`):**
  ```json
  {
    "success": true,
    "message": "Task created successfully",
    "data": {
      "task": {
        "_id": "6650b2c3d4e5f6a7b8c9d0e1",
        "userId": "6650a1b2c3d4e5f6a7b8c9d0",
        "title": "Submit Weekly Progress Report",
        "description": "Summarize completed sprint items",
        "priority": "high",
        "dueDate": "2026-12-25T12:30:00.000Z",
        "isCompleted": false,
        "completedAt": null,
        "createdAt": "2026-12-17T05:00:00.000Z",
        "updatedAt": "2026-12-17T05:00:00.000Z",
        "__v": 0
      }
    }
  }
  ```
- **Error Responses:** `401`, `403`, `422`.

### 4.2 List Personal Tasks (Search, Filter, Sort, Paginate)
- **Method & Path:** `GET /api/tasks`
- **Purpose:** Retrieve authenticated user's tasks with optional search, filters, sorting, and pagination.
- **Authentication:** Required | **CSRF:** Not required
- **Query Parameters (strict — unknown params or `userId` return `422`):**
  - `search` *(optional, string, trimmed, max `100` chars)*: case-insensitive partial match against `title` and `description` (regex-escaped).
  - `status` *(optional, default `"all"`)*: `"all" | "pending" | "completed" | "overdue" | "upcoming"`
  - `priority` *(optional)*: `"low" | "medium" | "high"`
  - `due` *(optional)*: `"today" | "tomorrow" | "this-week"` (evaluated in `Asia/Kolkata`, `this-week` = Mon–Sun, `[start, end)` bounds)
  - `sort` *(optional, default `"newest"`)*: `"newest" | "oldest" | "nearest" | "farthest" | "priority"`
  - `page` *(optional, positive int string, default `1`)*: `>= 1`
  - `limit` *(optional, positive int string, default `10`)*: `1–100`
- **Example Request:**
  `GET /api/tasks?search=report&status=pending&priority=high&due=this-week&sort=nearest&page=1&limit=10`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Tasks retrieved successfully",
    "data": {
      "tasks": [],
      "count": 0,
      "pagination": {
        "currentPage": 1,
        "totalPages": 0,
        "totalTasks": 0,
        "limit": 10,
        "hasNextPage": false,
        "hasPreviousPage": false
      }
    }
  }
  ```
- **Error Responses:** `401`, `422`.

### 4.3 Dashboard Statistics
- **Method & Path:** `GET /api/tasks/stats`
- **Purpose:** Compute real-time personal task statistics for the dashboard.
- **Authentication:** Required | **CSRF:** Not required
- **Query Parameters:** None allowed (strict empty query)
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Dashboard statistics retrieved successfully",
    "data": {
      "totalTasks": 10,
      "pendingTasks": 6,
      "completedTasks": 4,
      "overdueTasks": 2,
      "upcomingTasks": 3,
      "todayTasks": 2,
      "highPriorityPendingTasks": 3,
      "completionPercentage": 40
    }
  }
  ```
- **Error Responses:** `401`, `422`.

### 4.4 Get Individual Task
- **Method & Path:** `GET /api/tasks/:id`
- **Purpose:** Retrieve a single task owned by the authenticated user.
- **Authentication:** Required | **CSRF:** Not required
- **Path Parameter:** `id` — 24-character hex MongoDB ObjectId.
- **Success Response (`200 OK`):** `{ "success": true, "message": "Task retrieved successfully", "data": { "task": { ... } } }`
- **Error Responses:** `400` (`"Invalid task ID"`), `401`, `404` (`"Task not found"` for nonexistent or other user's tasks).

### 4.5 Update Task
- **Method & Path:** `PATCH /api/tasks/:id`
- **Purpose:** Partial update of `title`, `description`, `priority`, and/or `dueDate` on an owned task.
- **Authentication:** Required | **CSRF:** Required
- **Required Headers:** `Content-Type: application/json`, `X-CSRF-Token: <csrfToken>`
- **Request Body (strict, at least 1 field required, no creation defaults applied):**
  - `title` *(optional, string)*: trimmed, `1–150` chars
  - `description` *(optional, string)*: trimmed, max `2000` chars
  - `priority` *(optional)*: `"low" | "medium" | "high"`
  - `dueDate` *(optional, ISO 8601 date-time with timezone)*
- **Success Response (`200 OK`):** `{ "success": true, "message": "Task updated successfully", "data": { "task": { ... } } }`
- **Error Responses:** `400` (invalid ID), `401`, `403`, `404` (`"Task not found"`), `422` (validation / empty body / unauthorized fields like `isCompleted` or `userId`).

### 4.6 Delete Task
- **Method & Path:** `DELETE /api/tasks/:id`
- **Purpose:** Permanently delete an owned task.
- **Authentication:** Required | **CSRF:** Required
- **Required Headers:** `X-CSRF-Token: <csrfToken>`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Task deleted successfully"
  }
  ```
- **Error Responses:** `400`, `401`, `403`, `404` (`"Task not found"`).

### 4.7 Complete Task
- **Method & Path:** `PATCH /api/tasks/:id/complete`
- **Purpose:** Set `isCompleted: true` and `completedAt` (preserves original `completedAt` on repeated calls until reopened).
- **Authentication:** Required | **CSRF:** Required
- **Required Headers:** `X-CSRF-Token: <csrfToken>`
- **Success Response (`200 OK`):** `{ "success": true, "message": "Task marked as completed", "data": { "task": { ... } } }`
- **Error Responses:** `400`, `401`, `403`, `404` (`"Task not found"`).

### 4.8 Reopen Task
- **Method & Path:** `PATCH /api/tasks/:id/reopen`
- **Purpose:** Reset `isCompleted: false` and `completedAt: null`.
- **Authentication:** Required | **CSRF:** Required
- **Required Headers:** `X-CSRF-Token: <csrfToken>`
- **Success Response (`200 OK`):** `{ "success": true, "message": "Task reopened successfully", "data": { "task": { ... } } }`
- **Error Responses:** `400`, `401`, `403`, `404` (`"Task not found"`).

---

## 5. Profile & Password Endpoints (`/api/users`)

### 5.1 Get Profile
- **Method & Path:** `GET /api/users/profile`
- **Purpose:** Retrieve authenticated user's profile.
- **Authentication:** Required | **CSRF:** Not required
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Profile retrieved successfully",
    "data": {
      "user": {
        "id": "6650a1b2c3d4e5f6a7b8c9d0",
        "name": "Example User",
        "email": "user@example.com",
        "createdAt": "2026-12-16T10:00:00.000Z",
        "updatedAt": "2026-12-16T10:00:00.000Z"
      }
    }
  }
  ```
- **Error Responses:** `401`, `404`.

### 5.2 Update Profile
- **Method & Path:** `PATCH /api/users/profile`
- **Purpose:** Update authenticated user's `name` and/or `email`.
- **Authentication:** Required | **CSRF:** Required | **Rate Limit:** `passwordLimiter`
- **Required Headers:** `Content-Type: application/json`, `X-CSRF-Token: <csrfToken>`
- **Request Body (strict — at least `name` or `email` required):**
  - `name` *(optional, string)*: trimmed, `2–100` chars
  - `email` *(optional, string)*: trimmed, lowercased, valid email, max `254` chars
  - `currentPassword` *(required only when changing to a different email)*: `1–128` chars (not trimmed)
- **Success Response (`200 OK`):** `{ "success": true, "message": "Profile updated successfully", "data": { "user": { "id": "...", "name": "...", "email": "...", "createdAt": "...", "updatedAt": "..." } } }`
- **Error Responses:** `400` (`"Current password is incorrect"`), `401`, `403`, `409` (`"Email already registered"`), `422`, `429`.

### 5.3 Change Password
- **Method & Path:** `PATCH /api/users/change-password`
- **Purpose:** Change password, increment `tokenVersion` (invalidating all sessions across devices), and clear auth/CSRF cookies.
- **Authentication:** Required | **CSRF:** Required | **Rate Limit:** `passwordLimiter`
- **Required Headers:** `Content-Type: application/json`, `X-CSRF-Token: <csrfToken>`
- **Request Body (strict):**
  - `currentPassword` *(required, string)*: `1–128` chars (not trimmed)
  - `newPassword` *(required, string)*: `15–128` chars, must differ from `currentPassword`
  - `confirmNewPassword` *(required, string)*: must match `newPassword`
- **Success Response (`200 OK`):**
  ```json
  {
    "success": true,
    "message": "Password changed successfully. Please log in again."
  }
  ```
- **Error Responses:** `400` (`"Current password is incorrect"`), `401`, `403`, `409` (concurrent update conflict), `422`, `429`.

---

## 6. Frontend Authentication & Axios Integration Workflow

1. **Axios Configuration (`withCredentials`):**
   Configure a central Axios instance with `baseURL: 'http://localhost:5000/api'` and `withCredentials: true` so the browser automatically stores and sends HTTP-only `taskflow_token` and `taskflow_csrf` cookies. Never store JWTs in `localStorage` or `sessionStorage`.
2. **Retrieving a CSRF Token:**
   Call `GET /api/auth/csrf-token`. Read `response.data.data.csrfToken` (exact property path: `data.csrfToken`) and store it **in memory** (e.g., module variable / Axios header / React ref) — not in `localStorage`.
3. **Registering a User:**
   Ensure a pre-login `csrfToken` is fetched via `GET /api/auth/csrf-token`, then call `POST /api/auth/register` with header `X-CSRF-Token: <csrfToken>`. On `201`, redirect the user to the login page (registration does not establish a session).
4. **Logging In a User:**
   Ensure a pre-login `csrfToken` is present, call `POST /api/auth/login` with `X-CSRF-Token: <csrfToken>`. The backend sets the `taskflow_token` cookie and rotates `taskflow_csrf`.
5. **When CSRF Tokens Must Be Refreshed:**
   - On initial app boot (before any login/register mutation).
   - **Immediately after `POST /api/auth/login` succeeds:** Call `GET /api/auth/csrf-token` so the client holds the new session-bound `csrfToken` (pre-login CSRF tokens are rejected with `403` once authenticated).
   - After `POST /api/auth/logout` or `PATCH /api/users/change-password` before the next login/registration.
   - Automatically once if a mutation receives `403` due to a stale CSRF token.
6. **Restoring Authenticated Sessions:**
   On app mount, call `GET /api/auth/me` (with `withCredentials: true`). If `200`, hydrate `user` in AuthContext and immediately call `GET /api/auth/csrf-token` to obtain a valid session-bound CSRF token. If `401`, treat the user as unauthenticated.
7. **Protected Routes:**
   Keep an `isAuthChecking` loading flag while `GET /api/auth/me` runs on startup; render a spinner until resolved, then redirect unauthenticated users (`user === null`) to `/login`.
8. **Handling HTTP `401` Responses:**
   In an Axios response interceptor, on `401` (excluding expected `401` on `/auth/login` or initial `/auth/me` check), clear `user`, clear all cached tasks/filters/stats, clear the in-memory `csrfToken`, and redirect to `/login`.
9. **Handling CSRF HTTP `403` Responses:**
   When a state-changing request receives `403` with `"Invalid or missing CSRF token"`, call `GET /api/auth/csrf-token` to refresh the in-memory token and retry the request once; if retry fails or session expired (`401`), redirect to `/login`.
10. **Logout State Cleanup:**
    Call `POST /api/auth/logout` with `X-CSRF-Token`, then clear `user`, all task lists, dashboard stats, active filters, and the in-memory `csrfToken` (and fetch a fresh pre-login token if returning to `/login`).
11. **Password Change Session Invalidation:**
    `PATCH /api/users/change-password` increments `tokenVersion` and clears cookies on the server. Immediately clear `user`, tasks, stats, and `csrfToken` on the frontend and redirect to `/login` with a notification prompting re-login.
12. **Preventing Cross-Account Data Leakage on Account Switching:**
    Clear all task arrays, pagination state, active search/filter state, and dashboard statistics inside `AuthContext` / `TaskContext` whenever logging out, receiving `401`, changing password, or logging in as a user whose `id` differs from any prior state.

---

## 7. Task Filtering & Dashboard Data Semantics

### Overlapping Dashboard Counters (Important for UI)
The `GET /api/tasks/stats` endpoint returns:
- `totalTasks`: All personal tasks (`pendingTasks + completedTasks === totalTasks`).
- `pendingTasks`: Incomplete tasks (`isCompleted === false`).
- `completedTasks`: Completed tasks (`isCompleted === true`).
- `overdueTasks`: Incomplete tasks with `dueDate < now`.
- `upcomingTasks`: Incomplete tasks with `now <= dueDate <= now + 7 days`.
- `todayTasks`: Incomplete tasks whose `dueDate` falls in today's `Asia/Kolkata` calendar day (`[today 00:00 IST, tomorrow 00:00 IST)`).
- `highPriorityPendingTasks`: Incomplete tasks with `priority === "high"`.
- `completionPercentage`: `(completedTasks / totalTasks) * 100` rounded to 2 decimal places (`0` when `totalTasks === 0`).

**Do NOT sum `overdueTasks + upcomingTasks + todayTasks + highPriorityPendingTasks`:**
- `todayTasks` overlaps with `overdueTasks` (earlier today) and `upcomingTasks` (later today).
- `highPriorityPendingTasks` overlaps with `overdueTasks`, `upcomingTasks`, and `todayTasks`.
- Only `pendingTasks + completedTasks === totalTasks` forms a disjoint partition.

### Sorting & Date/Timezone Rules
- Supported `sort` values: `newest` (default), `oldest`, `nearest`, `farthest`, `priority` (`high` -> `medium` -> `low`).
- All `dueDate` values submitted on `POST /api/tasks` and `PATCH /api/tasks/:id` must be valid ISO 8601 date-time strings with `Z` or timezone offset (e.g., `2026-12-25T18:00:00+05:30` or `2026-12-25T12:30:00.000Z`).
- Date filters (`today`, `tomorrow`, `this-week`) evaluate calendar days in **`Asia/Kolkata`** (Monday–Sunday for `this-week`) using inclusive start (`>=`) and exclusive end (`<`) UTC boundaries.
