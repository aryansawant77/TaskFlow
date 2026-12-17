# TaskFlow Frontend Integration Plan (Phase 11 Readiness)

This document maps every frontend preview dependency, mock dataset, form callback, and state boundary in `frontend/` to the implemented TaskFlow backend documented in [API_REFERENCE.md](./API_REFERENCE.md).

---

## 1. Current Mock Data Locations

| Location | Contents | Purpose in Preview Mode |
| --- | --- | --- |
| `frontend/src/mocks/dashboardData.js` | `PREVIEW_USER`, `createInitialDashboardTasks()`, `deriveDashboardState()` | Single in-memory source of truth for preview user identity, 10 sample personal tasks, dashboard statistics, and sidebar counts. |
| `frontend/src/context/TaskPreviewContext.jsx` | React state (`user`, `tasks`, `now`), CRUD callbacks, modal/logout dialog state | Central preview store shared across Layout, Dashboard, Task pages, and Profile. |
| `frontend/src/hooks/useTaskPreview.js` | Hook reading `TaskPreviewContext` | Consumer hook used by workspace pages and layout shell. |
| `frontend/src/hooks/useProfilePreview.js` | Adapter over `useTaskPreview` & `useTheme` | Validates and previews profile display name changes and password schema validation without calling APIs. |
| `frontend/src/components/layout/ProfileDropdown.jsx` | Default fallback `user` prop (`{ name: 'Aryan Sawant', email: 'aryan@taskflow.app' }`) | Fallback prop when `user` is omitted; will read `AuthContext` user after integration. |

> Note: `AuthIllustration.jsx` contains static decorative sample UI (`SAMPLE_TASKS`) for visual presentation on `/login` and `/register` only and is **not** application task data.

---

## 2. Components & Pages Consuming Preview Data

| Consumer File | Preview Dependency | Target Source After Integration |
| --- | --- | --- |
| `frontend/src/layouts/DashboardLayout.jsx` | `useTaskPreview()` (`user`, `sidebarCounts`, `createTask`, `updateTask`, `toggleTaskCompletion`, `deleteTask`, `isLogoutDialogOpen`) | `AuthContext` (`user`, `logout`) + TanStack Query mutations (`useCreateTask`, `useUpdateTask`, `useCompleteTask`, `useReopenTask`, `useDeleteTask`, `useTaskStats`). |
| `frontend/src/pages/Dashboard.jsx` | `useTaskPreview()` (`user`, `stats`, `todayTaskList`, `upcomingDeadlines`, modal triggers) | `AuthContext` (`user`) + `useTaskStats()` + `useTasks({ due: 'today', limit: 5 })` + `useTasks({ status: 'upcoming', sort: 'nearest', limit: 4 })`. |
| `frontend/src/components/tasks/TaskPageView.jsx` | `useTaskPreview()` (`tasks`, `now`, mutations) + `applyTaskFiltersAndPagination()` | `useTasks(queryParams)` (server-side search, filters, sorting, pagination) + task mutations. |
| `frontend/src/pages/Profile.jsx` | `useProfilePreview()` (`user`, `stats`, `handleSaveProfile`, `handleChangePassword`, `openLogoutDialog`) | `useProfile()` (`GET /api/users/profile`) + `useTaskStats()` + `useUpdateProfile()` + `useChangePassword()` + `AuthContext.logout()`. |
| `frontend/src/pages/Login.jsx` | Local `onSubmit` setting `validationPassed` banner | `AuthContext.login()` (`POST /api/auth/login` + CSRF refresh). |
| `frontend/src/pages/Register.jsx` | Local `onSubmit` setting `validationPassed` banner | `authService.register()` (`POST /api/auth/register`) + redirect to `/login`. |

---

## 3. Authentication Integration Points

1. **Startup Session Hydration (`AuthContext.jsx`):**
   - Call `GET /api/auth/me` with `withCredentials: true` on app mount (`isAuthChecking = true` until settled).
   - If `200 OK`, set `user` from `response.data.data.user` and immediately fetch a session-bound CSRF token via `GET /api/auth/csrf-token`.
   - If `401 Unauthorized`, set `user = null` and ensure a pre-login CSRF token is available before submitting `/login` or `/register`.
2. **Route Protection (`AppRoutes.jsx`):**
   - Add `ProtectedRoute` wrapping `<DashboardLayout />` (renders loading spinner while `isAuthChecking`, redirects to `/login` when `!user`).
   - Add `PublicOnlyRoute` (or redirect guard) on `<AuthLayout />` to redirect authenticated users to `/dashboard`.
3. **Registration (`frontend/src/pages/Register.jsx`):**
   - Replace placeholder `onSubmit` with `POST /api/auth/register`.
   - Request fields match `registerSchema`: `{ name, email, password, confirmPassword }`.
   - On `201 Created`, display toast (`"Account created. Please sign in."`) and navigate to `/login` (registration does not auto-login).
   - Handle `409` (`"Email already registered"`), `422` field errors via `setError`, and `403` CSRF refresh retry.
4. **Login (`frontend/src/pages/Login.jsx`):**
   - Replace placeholder `onSubmit` with `POST /api/auth/login` (`{ email, password }`).
   - Immediately fetch `GET /api/auth/csrf-token` after login succeeds (because login rotates `taskflow_csrf` from `'anon'` to the authenticated session).
   - Set `user` in `AuthContext` and navigate to `/dashboard` (or intended location).
   - Handle `401` (`"Invalid email or password"`), `422`, and `429` rate-limit errors.

---

## 4. Task CRUD Integration Points

All `/api/tasks` requests enforce ownership via the `taskflow_token` cookie; never send `userId` from the client.

| Action | Frontend Trigger | Backend Endpoint & Payload | Response Field |
| --- | --- | --- | --- |
| Create task | `TaskForm` / `TaskModal` | `POST /api/tasks` (`{ title, description, priority, dueDate }`) | `response.data.data.task` |
| View individual task | `TaskRow` / `TaskCard` / `DashboardTaskItem` (`TaskDetailsModal`) | `GET /api/tasks/:id` (or hydrated list item with optional background refetch) | `response.data.data.task` |
| Edit task | `TaskForm` / `TaskModal` (`editingTask`) | `PATCH /api/tasks/:id` (changed fields only among `title`, `description`, `priority`, `dueDate`) | `response.data.data.task` |
| Complete task | `TaskCheckbox` / `TaskActionsMenu` / `TaskDetailsModal` | `PATCH /api/tasks/:id/complete` (no body) | `response.data.data.task` |
| Reopen task | `TaskCheckbox` / `TaskActionsMenu` / `TaskDetailsModal` | `PATCH /api/tasks/:id/reopen` (no body) | `response.data.data.task` |
| Delete task | `DeleteTaskDialog` (`ConfirmDialog`) | `DELETE /api/tasks/:id` | `{ success: true, message }` |

> Note: `buildTaskApiPayload` in `frontend/src/validators/taskSchemas.js` already converts `Asia/Kolkata` date + time into ISO 8601 UTC strings compatible with `POST /api/tasks` and `PATCH /api/tasks/:id`. For `PATCH`, send only modified fields (no creation defaults).

---

## 5. Dashboard Data Integration Points

- **Endpoint:** `GET /api/tasks/stats`
- **Response Mapping:**
  - Backend returns `data: { totalTasks, pendingTasks, completedTasks, overdueTasks, upcomingTasks, todayTasks, highPriorityPendingTasks, completionPercentage }`.
  - **Field Alignment Note:** Preview `deriveDashboardState()` currently exposes `completionRate`, whereas the backend returns `completionPercentage`. Align `TaskProgressChart.jsx` and `ProfileStatistics.jsx` to read `stats.completionPercentage ?? stats.completionRate ?? 0`.
- **Dashboard Lists:**
  - **Today's Tasks (`TodayTasks.jsx`):** `GET /api/tasks?due=today&sort=nearest&limit=5` (note: backend `GET /api/tasks?due=today` returns both pending and completed tasks due today, matching the `"X pending / Y total"` badge; `todayTaskTotal` comes from `pagination.totalTasks`, while `stats.todayTasks` equals incomplete tasks due today).
  - **Upcoming Deadlines (`UpcomingDeadlines.jsx`):** `GET /api/tasks?status=upcoming&sort=nearest&limit=4`.
  - **Loading & Error States:** Wire `isLoading`, `isError`, `error?.message`, and `refetch` directly into `Dashboard.jsx` (`DashboardSkeleton` and retry card).

---

## 6. Search, Filtering, Sorting & Pagination Integration Points

`useTaskFilters.js` and `buildBackendTaskQuery()` in `frontend/src/utils/taskFilterUtils.js` already produce backend-compatible query parameters:

- **Category Base Query Mappings:**
  - `/tasks` (`all`): user-selected `status`, `priority`, `due`, `search`, `sort`, `page`, `limit`
  - `/tasks/today` (`today`): `due=today` + user filters (`status`, `priority`, `search`, `sort`, `page`, `limit`)
  - `/tasks/upcoming` (`upcoming`): `status=upcoming` + user filters (`priority`, `due`, `search`, `sort`, `page`, `limit`)
  - `/tasks/pending` (`pending`): `status=pending` + user filters (`priority`, `due`, `search`, `sort`, `page`, `limit`)
  - `/tasks/completed` (`completed`): `status=completed` + user filters (`priority`, `due`, `search`, `sort`, `page`, `limit`)
  - `/tasks/overdue` (`overdue`): `status=overdue` + user filters (`priority`, `due`, `search`, `sort`, `page`, `limit`)
- **Backend Strictness Notes:**
  - Only include defined non-empty params (`search` max 100 trimmed chars, valid `status`/`priority`/`due`/`sort`, positive integers `page >= 1`, `1 <= limit <= 100`). Never send unknown query keys or `userId`.
  - Replace client-side `applyTaskFiltersAndPagination(...)` in `TaskPageView.jsx` with `GET /api/tasks` server results (`data.tasks` and `data.pagination`), keeping `TaskPagination.jsx` wired to backend `pagination` metadata (`currentPage`, `totalPages`, `totalTasks`, `limit`, `hasNextPage`, `hasPreviousPage`).
  - Handle pagination edge case after deletion: if `visibleTasks.length === 0 && pagination.currentPage > 1 && pagination.totalPages < pagination.currentPage`, decrement `page` to `Math.max(1, pagination.totalPages)`.
- **Sidebar Counts:**
  - Hydrate `pending`, `completed`, `upcoming`, `overdue`, `today`, and `all` (`totalTasks`) counts directly from `GET /api/tasks/stats` so sidebar badges update automatically whenever stats invalidate.

---

## 7. Profile Management Integration Points

- **Fetch Profile (`GET /api/users/profile`):** Hydrate `ProfileSummary` (`name`, `email`, `createdAt`) and `PersonalInformation`.
- **Update Profile (`PATCH /api/users/profile`):**
  - Payload built by `buildProfileUpdatePayload(values, user)` (`{ name?, email?, currentPassword? }`).
  - Handle `400` (`"Current password is incorrect"`) on `currentPassword` field, `409` (`"Email already registered"`) on `email` field, and `429` password rate-limit alerts.
  - On `200 OK`, update `AuthContext` user and invalidate `['profile']` / `['auth', 'me']`.
- **Change Password (`PATCH /api/users/change-password`):**
  - Payload built by `buildChangePasswordPayload(values)` (`{ currentPassword, newPassword, confirmNewPassword }`).
  - On `200 OK`, backend increments `tokenVersion` and clears `taskflow_token` / `taskflow_csrf` cookies across all sessions.
  - Frontend must immediately clear `AuthContext` user, clear all TanStack Query caches (`queryClient.clear()`), clear in-memory CSRF token, fetch a fresh pre-login CSRF token, display a confirmation toast (`"Password changed. Please sign in again."`), and navigate to `/login`.

---

## 8. Required Frontend API Services

Extend `frontend/src/services/api.js` and add modular service files under `frontend/src/services/`:

- `frontend/src/services/api.js`:
  - `baseURL`: `import.meta.env.VITE_API_URL || 'http://localhost:5000/api'`
  - `withCredentials: true`
  - In-memory CSRF store (`setCsrfToken`, `getCsrfToken`, `clearCsrfToken`, `refreshCsrfToken`)
  - Request interceptor injecting `X-CSRF-Token` on `POST`, `PUT`, `PATCH`, `DELETE`
  - Response interceptor:
    - On `403` CSRF failure (`!originalRequest._csrfRetry`), refresh `GET /api/auth/csrf-token` once and retry.
    - On `401` (except `/auth/login` or startup `/auth/me` probe), emit global unauthorized callback to clear auth/query cache and redirect to `/login`.
- `frontend/src/services/authService.js`: `fetchCsrfToken()`, `register()`, `login()`, `getMe()`, `logout()`
- `frontend/src/services/taskService.js`: `getTasks(params)`, `getTaskStats()`, `getTaskById(id)`, `createTask(payload)`, `updateTask(id, payload)`, `completeTask(id)`, `reopenTask(id)`, `deleteTask(id)`
- `frontend/src/services/userService.js`: `getProfile()`, `updateProfile(payload)`, `changePassword(payload)`

---

## 9. Suggested TanStack Query Keys

Scope user-specific queries safely or clear the entire `QueryClient` on logout/account switch:

```js
export const queryKeys = {
  auth: {
    me: ['auth', 'me'],
  },
  profile: {
    detail: ['profile'],
  },
  tasks: {
    all: ['tasks'],
    lists: () => ['tasks', 'list'],
    list: (category, queryParams) => ['tasks', 'list', category, queryParams],
    stats: () => ['tasks', 'stats'],
    detail: (taskId) => ['tasks', 'detail', taskId],
  },
};
```

---

## 10. Required Cache Invalidation Behavior

| Mutation | Queries to Invalidate / Update |
| --- | --- |
| `createTask` | `queryKeys.tasks.lists()`, `queryKeys.tasks.stats()` |
| `updateTask(id)` | `queryKeys.tasks.lists()`, `queryKeys.tasks.stats()`, `queryKeys.tasks.detail(id)` |
| `completeTask(id)` | `queryKeys.tasks.lists()`, `queryKeys.tasks.stats()`, `queryKeys.tasks.detail(id)` |
| `reopenTask(id)` | `queryKeys.tasks.lists()`, `queryKeys.tasks.stats()`, `queryKeys.tasks.detail(id)` |
| `deleteTask(id)` | `queryKeys.tasks.lists()`, `queryKeys.tasks.stats()`, remove `queryKeys.tasks.detail(id)` |
| `updateProfile` | `queryKeys.profile.detail`, `queryKeys.auth.me` (plus sync `AuthContext` `user`) |
| `changePassword` | `queryClient.clear()` + clear `AuthContext` + redirect `/login` |
| `logout` / `401` | `queryClient.clear()` + clear `AuthContext` + redirect `/login` |

---

## 11. Cookie and CSRF Requirements

- **Cookies:** `taskflow_token` and `taskflow_csrf` are `httpOnly: true`, `sameSite: 'lax'`, `path: '/'` cookies managed exclusively by Express.
- **No Web Storage for Secrets:** Never read, write, or mirror JWTs, passwords, or CSRF tokens in `localStorage` or `sessionStorage`. Only non-sensitive UI preferences (`taskflow-theme`, `taskflow-sidebar-collapsed`, `taskflow-task-view`) belong in `localStorage`.
- **CSRF Lifecycle:**
  1. Fetch `GET /api/auth/csrf-token` on app boot (pre-login `'anon'` scope) or lazily before first mutation.
  2. Store `data.csrfToken` strictly in JS memory.
  3. Refresh via `GET /api/auth/csrf-token` **immediately after `POST /api/auth/login`**.
  4. Clear in-memory token and refresh pre-login token after `POST /api/auth/logout` or `PATCH /api/users/change-password`.

---

## 12. Logout and Account-Switching Cleanup

To guarantee strict per-user privacy on shared browsers:

1. **On Logout (`POST /api/auth/logout`):**
   - Clear `AuthContext` `user` (`null`).
   - Run `queryClient.cancelQueries()` followed by `queryClient.clear()` (never leave previous user's tasks, dashboard stats, or profile cached in memory).
   - Reset UI modal/selection state (close open `TaskModal`, `TaskDetailsModal`, `DeleteTaskDialog`, clear search input).
   - Clear in-memory CSRF token and fetch a fresh pre-login token for `/login`.
2. **On Account Switch (`POST /api/auth/login`):**
   - Clear any stale cached queries (`queryClient.clear()`) before hydrating the newly logged-in user's queries so User B can never briefly flash User A's stale data.
3. **On Session Expiry (`401`):**
   - Apply the exact same cleanup sequence and redirect to `/login`.

---

## 13. Mock Files & Preview Helpers to Remove After Phase 11 Integration

Once live backend queries, mutations, and `AuthContext` are verified end-to-end:

- Remove `frontend/src/mocks/dashboardData.js` (and `frontend/src/mocks/` directory).
- Replace/remove `frontend/src/context/TaskPreviewContext.jsx` and `frontend/src/context/taskPreviewContext.js` (split cleanly into `AuthContext.jsx` + `TaskModalContext.jsx` or UI modal hook, without storing server task lists in Context).
- Replace `frontend/src/hooks/useTaskPreview.js` and `frontend/src/hooks/useProfilePreview.js` with TanStack Query hooks (`useTasks.js`, `useTaskStats.js`, `useTaskMutations.js`, `useProfile.js`).
- Remove client-side preview-only filtering execution in `TaskPageView.jsx` (keep `buildBackendTaskQuery`, `buildPageTokens`, and query normalization helpers in `taskFilterUtils.js`).
