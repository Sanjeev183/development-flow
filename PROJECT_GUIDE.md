# DevelopmentFlow Project Guide

This guide explains how the implemented application works using the actual files and functions in this repository. Use it to prepare for a technical interview walkthrough.

---

## 1. What DevelopmentFlow does and why it is useful

DevelopmentFlow is an engineering incident workspace. Teams can report outages, assign owners, track severity/status, leave investigation notes, watch SLA deadlines, and capture resolutions.

It solves the “scattered Slack + spreadsheet” problem by storing everything in MongoDB and exposing it through a React UI and Express APIs.

---

## 2. How frontend, backend, and database communicate

1. The React app (`frontend/src`) calls REST endpoints through Axios (`frontend/src/api/client.js`).
2. The Axios client attaches `Authorization: Bearer <JWT>` from `localStorage`.
3. Express routes in `backend/src/routes` receive requests.
4. Controllers call service functions that enforce business rules.
5. Services use Mongoose models to read/write MongoDB (Atlas or local via `MONGODB_URI`, or memory DB in tests).

Example create-incident path:

`IncidentFormPage.jsx` → `api/incidents.createIncident` → `POST /api/incidents` → `incidentController.create` → `incidentService.createIncident` → `Incident.create(...)`

---

## 3. Purpose of each major folder

### Backend

| Folder | Purpose |
|--------|---------|
| `backend/src/config` | Environment loading (`env.js`) and Mongo connection (`db.js`) |
| `backend/src/models` | Mongoose schemas |
| `backend/src/middleware` | Auth, validation, centralized errors |
| `backend/src/validators` | `express-validator` request rules |
| `backend/src/controllers` | Thin HTTP handlers |
| `backend/src/services` | Business logic |
| `backend/src/routes` | URL mapping |
| `backend/src/utils` | JWT helpers, ApiError, response helpers, severity ranking |
| `backend/src/jobs` | Background SLA monitor (`slaMonitor.js`) |
| `backend/src/seed` | Demo data script |
| `backend/tests` | Jest + Supertest suite |

### Frontend

| Folder | Purpose |
|--------|---------|
| `frontend/src/api` | Axios wrappers for each resource |
| `frontend/src/context` | Auth state (`AuthContext.jsx`) |
| `frontend/src/components` | Layout, badges, dialogs, protected routes |
| `frontend/src/pages` | Route-level screens |
| `frontend/src/utils` | Date/SLA formatting helpers |

---

## 4. Purpose of each MongoDB model

- **`User.js`** — accounts, bcrypt password hashing in a `pre('save')` hook, `comparePassword`, `toSafeObject` (never exposes password).
- **`Service.js`** — systems that incidents can affect.
- **`Incident.js`** — core ticket with severity, status, assignee, SLA, resolution fields.
- **`Comment.js`** — investigation notes linked to an incident and author.
- **`ActivityLog.js`** — append-only history of important actions.

---

## 5. Important API endpoints and responsibilities

- `POST /api/auth/register` / `login` — create account or issue JWT (`authService.js`)
- `GET /api/auth/me` — validate token and return current user
- `GET /api/dashboard/stats` — aggregations for dashboard cards (`dashboardService.getDashboardStats`)
- `POST /api/incidents` — create + activity logs (`incidentService.createIncident`)
- `PATCH /api/incidents/:id` — updates with transition/resolution/assignment rules
- `POST /api/incidents/:id/comments` — add note + `comment_added` activity
- `GET /api/incidents/:id/activity` — chronological/reverse timeline
- `GET /api/health` — deployment health probe

---

## 6. How JWT authentication works

1. `config/env.js` **requires** `JWT_SECRET` at startup (no insecure default). Missing secret → process fails with a configuration error.
2. On login/register, `authService` verifies credentials and calls `signToken` in `utils/jwt.js`.
3. `middleware/rateLimit.js` → `authRateLimiter` limits login/register attempts (20 / 15 minutes / IP).
4. Frontend stores the token in `localStorage` (`AuthContext.jsx`).
5. Axios request interceptor adds the Bearer token.
6. `middleware/auth.js` → `authenticate` verifies the token with `verifyToken`, loads the user, and sets `req.user`.
7. `authorize('admin')` blocks non-admin actions such as deleting incidents or changing roles.
8. Missing/expired/invalid tokens return `401` with a clear message.

---

## 7. How incident assignment and status transitions work

Assignment is validated in `incidentService.assertEligibleAssignee`:

- Assignee must exist
- Role must be `engineer` or `admin`

Status changes use `assertStatusTransition` and `ALLOWED_TRANSITIONS`:

- `open` → `investigating` | `resolved` | `closed`
- `investigating` → `open` | `resolved` | `closed`
- `resolved` → `closed` | `investigating`
- `closed` → `investigating` (admin only)

Invalid transitions return HTTP 400/403 from the backend (not only UI restrictions).

---

## 8. How SLA deadlines and overdue detection work

Implemented in `backend/src/services/slaService.js` and `backend/src/jobs/slaMonitor.js`:

- `isOverdue(incident)` compares `slaDeadline` to `Date.now()` for active statuses (`open`, `investigating`).
- `checkAndRecordSlaBreach(incident)` uses an atomic `findOneAndUpdate` on `slaBreached: false` so only one breach event is written.
- `scanAndRecordBreaches()` queries overdue active incidents that are not yet breached and processes them.
- `startSlaMonitor()` in `jobs/slaMonitor.js` runs that scan on an interval (default 60s) from `server.js` after Mongo connects — so breaches are recorded even if nobody opens the dashboard.
- List/get/dashboard paths still call the same helper for immediate feedback.

Resolved/closed incidents are not scanned as overdue/active.

---

## 9. How activity logs and comments are created

- `activityService.logActivity(...)` inserts an `ActivityLog` document.
- Incident create/assign/status/severity/resolve/comment flows call it from `incidentService`.
- `updateIncident` logs specific events (`assigned`, `severity_changed`, `resolved`, `closed`, `reopened`, `status_changed`) and only writes a generic `updated` event when no specific event was logged but other fields changed.
- Reopening a closed incident logs `reopened` once (not also `status_changed`).
- Comments are stored in `Comment` and listed oldest-first via `listComments`.
- Detail page loads both endpoints and renders notes + timeline (`IncidentDetailPage.jsx`).

Severity list sorting uses `utils/severity.js` (`Critical > High > Medium > Low`) via `sortBySeverityDesc` when `?sort=severity`.

---

## 10. Trace one complete incident workflow

Example: engineer reports an API outage and later resolves it.

1. **UI create** — `IncidentFormPage` submits title, service, severity, SLA.
2. **API create** — `POST /api/incidents` → `incidentService.createIncident`.
3. **DB write** — `Incident` document saved; `ActivityLog` `created` (and maybe `assigned`).
4. **UI investigate** — detail page button sets status to `investigating`.
5. **Notes** — engineer posts a comment → `Comment` + `comment_added` activity.
6. **SLA** — if deadline passes while still active, the background monitor or the next read/list/dashboard call records `slaBreached` once.
7. **Resolve** — detail page resolve form sends `status: 'resolved'` + `resolutionSummary`.
8. **Rule check** — backend rejects resolve without summary; on success sets `resolvedAt` and logs `resolved`.
9. **Dashboard** — `getDashboardStats` recounts open/investigating/resolved/overdue from MongoDB.
10. **History** — activity timeline shows the full sequence for interview explanation.

---

## Suggested interview talking points

- Why business rules live in `services` instead of only React forms
- How JWT + role middleware protect APIs
- Why SLA breach is written with an atomic update
- How tests use memory MongoDB while development uses Atlas or local MongoDB via `MONGODB_URI`
