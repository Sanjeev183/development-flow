# DevelopmentFlow

**Engineering Incident Management Platform**

DevelopmentFlow is a full-stack MERN application that helps engineering teams report, assign, investigate, and resolve production incidents with SLA tracking, collaboration notes, and an auditable activity history.

This project was built as a Software Developer Intern technical assessment for Frigga Cloud Labs. It is runnable locally, covered by automated tests, and documented for interview walkthroughs.

---

## Problem and solution

Engineering teams often track outages through chat threads and spreadsheets. That makes ownership, progress, overdue risk, and resolution history hard to see.

DevelopmentFlow provides a centralized workspace to:

1. Report technical incidents
2. Assign incidents to engineers
3. Track severity and status
4. Collaborate with investigation notes
5. Monitor SLA deadlines and breaches
6. Keep an activity timeline
7. Document root causes and resolutions

---

## Features

- JWT authentication with Admin and Engineer roles
- Dashboard statistics calculated from MongoDB (not hardcoded)
- Incident CRUD with search, filtering, and sorting
- Service management and incident–service association
- Investigation comments and activity logs
- SLA overdue detection with one-time breach recording and a background scanner
- Login/register rate limiting and required `JWT_SECRET` (no insecure default)
- Resolution workflow requiring a resolution summary
- Service list with live incident statistics
- Seed script with demo accounts and realistic sample data (development only)
- Automated backend and frontend tests (**44 passed**)

---

## Technology stack

| Layer | Technology |
|-------|------------|
| Frontend | React, Vite, React Router, Axios, Tailwind CSS |
| Backend | Node.js, Express.js, JWT, bcryptjs, express-validator |
| Database | MongoDB + Mongoose (Atlas or local) |
| Testing | Jest + Supertest + mongodb-memory-server; Vitest + React Testing Library |

---

## Architecture

```text
React (Vite)  --Axios JWT-->  Express REST API  --Mongoose-->  MongoDB
                                      |
                               Jest tests use
                            mongodb-memory-server
```

Backend layers:

`routes → controllers → services → models`

Important frontend pieces:

- `frontend/src/context/AuthContext.jsx` — login/register, token storage, current user
- `frontend/src/api/*` — Axios clients for auth, incidents, services, users, dashboard
- `frontend/src/pages/*` — Dashboard, Incidents, Incident detail, Services, Users, Profile

Important backend pieces:

- `backend/src/middleware/auth.js` — JWT authenticate + role authorize
- `backend/src/services/incidentService.js` — transitions, assignment, resolution rules
- `backend/src/services/slaService.js` + `jobs/slaMonitor.js` — overdue / breach scan
- `backend/src/middleware/errorHandler.js` — centralized HTTP errors

---

## Folder structure

```text
DevelopmentFlow/
├── backend/
│   ├── src/
│   │   ├── config/          # env + MongoDB connection
│   │   ├── models/          # User, Incident, Service, Comment, ActivityLog
│   │   ├── middleware/      # auth, validation, errors, rate limit
│   │   ├── validators/
│   │   ├── controllers/
│   │   ├── services/        # business rules (SLA, transitions, etc.)
│   │   ├── jobs/            # background SLA monitor
│   │   ├── routes/
│   │   ├── utils/
│   │   ├── seed/
│   │   ├── app.js
│   │   └── server.js
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── utils/
│   │   └── App.jsx
│   ├── .env.example
│   └── package.json
├── docs/screenshots/        # real UI screenshots
├── README.md
├── PROJECT_GUIDE.md
├── CODE0_USAGE.md
├── TEST_REPORT.md
└── .gitignore
```

---

## Database models and integration

- **User** — name, email, bcrypt-hashed password, role (`admin` | `engineer`)
- **Service** — name, description, status (`operational` | `degraded` | `outage`)
- **Incident** — title, description, severity, status, reporter, assignee, service, SLA fields, resolution fields
- **Comment** — incident, author, body
- **ActivityLog** — incident, actor, action, details, metadata

Relationships use Mongoose ObjectId references. Passwords are never returned in API responses. The API connects via `MONGODB_URI` in `backend/.env` (Atlas connection string or local MongoDB URI).

---

## API summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/health` | No | Health check |
| POST | `/api/auth/register` | No | Register engineer |
| POST | `/api/auth/login` | No | Login |
| GET | `/api/auth/me` | Yes | Current user |
| GET | `/api/users` | Yes | List users |
| POST | `/api/users` | Admin | Create user |
| PATCH | `/api/users/:id` | Yes* | Update profile |
| PATCH | `/api/users/:id/role` | Admin | Change role |
| GET/POST | `/api/services` | Yes / Admin | List / create |
| PATCH/DELETE | `/api/services/:id` | Admin | Update / delete |
| GET/POST | `/api/incidents` | Yes | List / create |
| GET/PATCH | `/api/incidents/:id` | Yes | Get / update |
| DELETE | `/api/incidents/:id` | Admin | Delete |
| GET/POST | `/api/incidents/:id/comments` | Yes | Comments |
| GET | `/api/incidents/:id/activity` | Yes | Activity timeline |
| GET | `/api/dashboard/stats` | Yes | Dashboard metrics |

---

## Installation and environment setup

```bash
cd Development Flow/backend
cp .env.example .env
npm install

cd ../frontend
cp .env.example .env
npm install
```

### Backend (`backend/.env`)

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string_here
JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
# SLA_SCAN_INTERVAL_MS=60000
```

Generate a secret with `openssl rand -hex 32`. The API will not start without `JWT_SECRET`.

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000/api
```

Never commit real `.env` files. Only `.env.example` placeholders are tracked.

### MongoDB

Use either:

1. **MongoDB Atlas** — create a free cluster, database user, allow your IP, paste the connection string into `MONGODB_URI`, or
2. **Local MongoDB** — point `MONGODB_URI` at `mongodb://127.0.0.1:27017/Development Flow` (or your local URI).

---

## Run instructions

Terminal 1 — backend:

```bash
cd DevelopmentFlow/backend
npm run seed    # first time / demo data (development only)
npm run dev
```

Terminal 2 — frontend:

```bash
cd DevelopmentFlow/frontend
npm run dev
```

Open `http://localhost:5173` (or the port Vite prints if 5173 is busy).

Health check: `GET http://localhost:5000/api/health`

### Demo accounts (development seed only)

| Email | Password | Role |
|-------|----------|------|
| `admin@Development Flow.local` | `Admin123!` | admin |
| `engineer1@Development Flow.local` | `Engineer123!` | engineer |
| `engineer2@Development Flow.local` | `Engineer123!` | engineer |

Do not use these credentials in production. Seed refuses to run when `NODE_ENV=production`.

Force recreate seed incidents:

```bash
cd DevelopmentFlow/backend
SEED_RESET=true npm run seed
```

---

## Testing

### Backend

```bash
cd DevelopmentFlow/backend
npm test
```

**Verified result:** 9 suites passed, **38 tests passed**.

### Frontend

```bash
cd DevelopmentFlow/frontend
npm test
```

**Verified result:** 3 files passed, **6 tests passed**.

### Combined

**Total: 44 tests passed, 0 failed.**

See [`TEST_REPORT.md`](./TEST_REPORT.md) for suite-level detail and live UI verification notes.

Frontend production build:

```bash
cd DevelopmentFlow/frontend
npm run build
```

---

## Screenshots

Captured from a running local instance (seeded data).

### Login

![DevelopmentFlow login](docs/screenshots/01-login.png)

### Dashboard

![DevlopmentFlow dashboard](docs/screenshots/02-dashboard.png)

### Incident list

![DevelopmentFlow incidents](docs/screenshots/03-incidents.png)

### Incident detail (notes + activity)

![DevelopmentFlow incident detail](docs/screenshots/04-incident-detail.png)

### Services

![DevelopmentFlow services](docs/screenshots/05-services.png)

### Users (admin)

![DevelopmentFlow users](docs/screenshots/06-users.png)

---

## Demo URL

No public hosted demo is included with this submission. The application runs fully locally with the setup steps above. Screenshots document the verified UI.

---

## Known limitations and future improvements

- No public cloud deployment URL in this submission (local run + screenshots preferred over an unreliable demo).
- SLA background scan defaults to every 60s (`SLA_SCAN_INTERVAL_MS`); it is not instantaneous.
- No real-time websocket updates; refresh/navigation reloads data.
- No email/Slack notifications for SLA breaches.
- Assignee picker loads all users (fine for small teams; not paginated).
- Closed incidents can only be reopened by admins.
- Future improvements: hosted staging demo, notifications, richer E2E browser suite, pagination for large user lists.

---

## AI development experience

AI coding assistance (Cursor) accelerated scaffolding, wiring, test drafting, and documentation structure.

Human review and verification included:

- Defining assessment requirements and business rules
- Inspecting API/auth/SLA logic for correctness
- Running automated tests and fixing failures
- Confirming env/secret handling (no invented credentials, `.env` never committed)
- Completing genuine Code0 activities in VS Code and documenting independent verification

AI did not replace understanding of the architecture. Important paths are explained in [`PROJECT_GUIDE.md`](./PROJECT_GUIDE.md) with real filenames.

---

## Code0 usage (required)

Genuine Code0 VS Code extension activities are documented in [`CODE0_USAGE.md`](./CODE0_USAGE.md).

Four completed activities:

1. **Architecture / incident create path** — traced React → Express → MongoDB; verified against source and live create/list flows.
2. **Auth / JWT / RBAC** — reviewed hashing, tokens, frontend storage, and role gates; verified admin vs engineer access (including HTTP 403).
3. **Validation and errors** — reviewed express-validator, middleware, `ApiError`, and status codes; verified with invalid payloads and tests.
4. **Test organization** — reviewed Jest/Vitest/Supertest/MongoMemoryServer layout and gaps; independently ran all **44** tests and manual UI checks.

---

## Further reading

- [`PROJECT_GUIDE.md`](./PROJECT_GUIDE.md) — interview-oriented walkthrough of the implemented code
- [`CODE0_USAGE.md`](./CODE0_USAGE.md) — Code0 activity log
- [`TEST_REPORT.md`](./TEST_REPORT.md) — verified test results
