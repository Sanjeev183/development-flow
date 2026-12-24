# Code0 Usage Log

Assessment requirement: genuine use of the **Code0** VS Code extension  
Marketplace: https://marketplace.visualstudio.com/items?itemName=frigga.code0

**Note:** Cursor and Code0 are separate tools. The activities below were performed with Code0 in VS Code against this repository, then independently verified by reading source files, running the app, and executing automated tests.

---

## How this project was opened in VS Code with Code0

1. Installed / enabled the Code0 extension from the marketplace link above.
2. Opened the `DevelopmentFlow` folder in VS Code.
3. Used Code0 to inspect architecture, authentication, validation/error handling, and test coverage.
4. Independently verified every finding against real files and test runs before documenting outcomes.

---

## Activity 1 — MERN architecture and incident creation path

**Status:** Completed

- **Development task:** Understand how Development`Flow is structured end-to-end and how a new incident moves from the React UI into MongoDB.
- **What I asked Code0 to help with:** Analyze the MERN architecture and trace incident creation from React through Express to MongoDB.
- **How Code0 assisted:** Mapped the create path across frontend form/API client, Express route/controller/service layers, and the `Incident` Mongoose model, clarifying where validation and activity logging happen.
- **What I independently inspected, tested, or verified:**
  - Read `frontend/src/pages/IncidentFormPage.jsx`, `frontend/src/api/incidents.js`, `backend/src/routes/incidentRoutes.js`, `backend/src/controllers/incidentController.js`, `backend/src/services/incidentService.js`, and `backend/src/models/Incident.js`.
  - Created incidents through the seeded local API and confirmed dashboard/list counts updated from MongoDB.
- **Actual outcome:** Confirmed a clear layered flow (`UI → Axios → route → controller → service → model`) suitable for interview explanation, with no unexplained gaps in the create path.

---

## Activity 2 — Authentication, JWT, and role-based authorization

**Status:** Completed

- **Development task:** Validate that login/register, password hashing, JWT issuance, frontend token storage, and admin/engineer authorization are implemented correctly.
- **What I asked Code0 to help with:** Analyze authentication, password hashing, JWT handling, frontend token storage, and role-based authorization.
- **How Code0 assisted:** Highlighted bcrypt hashing in the User model, JWT sign/verify helpers, Express `authenticate`/`authorize` middleware, and frontend `AuthContext` + Axios Bearer attachment.
- **What I independently inspected, tested, or verified:**
  - Reviewed `backend/src/models/User.js`, `backend/src/services/authService.js`, `backend/src/middleware/auth.js`, `backend/src/utils/jwt.js`, and `frontend/src/context/AuthContext.jsx`.
  - Logged in as `admin@Development Flow.local`, confirmed Users admin page access, and verified engineer-restricted paths return HTTP 403 via API checks.
  - Confirmed passwords are never returned in API responses and `JWT_SECRET` is required at startup.
- **Actual outcome:** Auth and RBAC behave as designed; admin-only workflows (users, service delete, incident delete) are enforced on the server, not only in the UI.

---

## Activity 3 — Validation, middleware, and centralized error handling

**Status:** Completed

- **Development task:** Ensure Express routes validate input and return consistent HTTP errors for bad requests and forbidden actions.
- **What I asked Code0 to help with:** Review Express routes, `express-validator`, validation middleware, controller/service error handling, centralized errors, and HTTP status codes.
- **How Code0 assisted:** Walked through validator modules, the shared `validate` middleware, `ApiError` usage in services, and the centralized error handler mapping to status codes.
- **What I independently inspected, tested, or verified:**
  - Inspected `backend/src/validators/*`, `backend/src/middleware/validate.js`, `backend/src/middleware/errorHandler.js`, and `backend/src/utils/ApiError.js`.
  - Exercised invalid payloads (short password, resolve without summary, invalid status transitions) through tests and API calls.
- **Actual outcome:** Validation failures return 400 with field messages; business-rule violations use explicit 400/403/404 responses; unexpected errors are handled centrally without leaking stack traces to clients in production mode.

---

## Activity 4 — Test organization and coverage gaps

**Status:** Completed

- **Development task:** Understand how backend and frontend tests are organized and what major workflows they cover.
- **What I asked Code0 to help with:** Review backend and frontend test organization, Supertest, Jest, Vitest, React Testing Library, MongoMemoryServer, and missing test coverage.
- **How Code0 assisted:** Summarized suite layout (auth, incidents, RBAC, SLA, activity, severity, service stats, security) and frontend unit/component tests, and pointed out areas with thinner coverage (full browser E2E, notification channels).
- **What I independently inspected, tested, or verified:**
  - Ran `cd backend && npm test` → **9 suites, 38 tests passed**.
  - Ran `cd frontend && npm test` → **3 files, 6 tests passed**.
  - Reviewed `backend/tests/setup.js` (memory MongoDB) and frontend Vitest setup.
  - Manually verified live UI workflows (login, dashboard, incidents, comments, services, users) against a running local stack.
- **Actual outcome:** Automated suites cover core API/business rules; remaining gaps are optional E2E/notification coverage, not blockers for the assessment submission. Manual browser verification filled the highest-risk workflow gaps.

---

## Completion checklist

- [x] Opened `Development Flow` in VS Code
- [x] Installed/enabled Code0
- [x] Completed 4 genuine activities above
- [x] Verified each claim against real project files/tests/UI
- [x] Ready to demonstrate Code0 usage if asked during assessment review
