<img width="959" height="462" alt="image" src="https://github.com/user-attachments/assets/03a2f503-b33b-4644-a4f7-063cf4eb6b64" /># UptimeWatch - Website & API Uptime Monitoring Platform

Live application: https://uptimewatch-ecru.vercel.app/

Repository: https://github.com/amrutags288-hub/UptimeWatch_

Video Link: https://drive.google.com/drive/folders/1bPAZ_kXZbZW73o8CUAPZ5-ckgN5J2aDm?usp=sharing

UptimeWatch is a full-stack MERN application that watches your websites and APIs around the clock. You register the URLs you depend on, and a background scheduler checks each one at its own interval, records every result, calculates uptime and response times, and **automatically opens an incident the moment a site stops responding correctly** (closing it, with the downtime recorded, when it recovers).

## Problem Statement & Engineering Approach

Teams often discover that a site or API is down only when a customer complains. Checking manually does not scale, and a page that "loads" can still be broken (a 500 error, a timeout, a wrong status code).

UptimeWatch solves this by:

- sending real HTTP requests on a schedule and judging each result against the status code the user expects,
- storing every check so uptime and response-time trends can be calculated,
- turning consecutive failures into a single, trackable **incident** with a start time, a reason and a duration,
- keeping each user's monitors, history and incidents strictly separate.

## Key Features

- **Authentication and data isolation:** register and sign in with email and password (JWT, bcrypt-hashed passwords, rate-limited auth routes). Every monitor, check result and incident belongs to one user and cannot be read or changed by another.
- **Monitor management:** add, edit, pause/resume and delete URLs. Per monitor: name, URL, check interval (1, 5, 10, 30 or 60 minutes) and the expected status code. Up to 10 monitors per user. A **Check now** button runs a check on demand.
- **Automatic checking:** a `node-cron` job runs every minute and checks every active monitor whose interval has elapsed. A 10 second timeout and an overlap guard keep runs safe.
- **Automatic incident management:** the first failed check opens an incident; recovery closes it and stores the downtime. A unique partial index guarantees **at most one open incident per monitor**, even if two checks overlap.
- **Dashboard:** total, operational and down counts, 24-hour uptime, average response time, and a **heartbeat strip** per website (bar height = response time, red bar = failed check). Refreshes every 30 seconds.
- **History, search and filters:** per-monitor response-time chart and check history, plus an incident list, filterable by result/status, website and date range, with pagination.
- **Security and robustness:** request validation (express-validator), centralized error handling, helmet security headers, CORS control, auth rate limiting, and an **SSRF guard** that rejects URLs pointing to private or internal addresses.
- **Storage hygiene:** check history is deleted automatically after 30 days using a MongoDB TTL index.

### How a check is judged

| Outcome | Result | Incident |
|---|---|---|
| Response status equals the expected status | **Up** | Closes an open incident, stores downtime |
| Response status differs (for example 500 instead of 200) | **Down** ("Expected 200 but received 500") | Opens one if none is open |
| No response within 10 seconds | **Down** ("Request timed out") | Opens one if none is open |
| DNS or network error | **Down** (error message stored) | Opens one if none is open |
| URL resolves to a private/internal address | Rejected at creation and again at check time | - |

## Technologies Used

| Layer | Technology | Purpose |
|---|---|---|
| Database | MongoDB and Mongoose | Users, monitors, check results and incidents, with compound, unique-partial and TTL indexes |
| Backend | Node.js and Express 5 | Modular REST API, JWT auth, central error handling |
| Scheduling | node-cron | Runs due checks every minute |
| HTTP checks | Axios | Sends monitored requests with timeout and size limits |
| Validation and security | express-validator, bcryptjs, jsonwebtoken, helmet, cors, express-rate-limit | Input validation, password hashing, auth, security headers, rate limiting |
| Frontend | React 19, Vite, React Router, Recharts, Axios | Responsive dashboard, charts, filters and forms |
| Testing | Jest, Supertest, mongodb-memory-server | Isolated unit and API integration tests with an in-memory database |
| DevOps | Docker, Docker Compose, nginx | One-command containerised run |

## Application Architecture

```mermaid
flowchart LR
    Client["React 19 + Vite SPA"] -->|"REST JSON + Bearer JWT"| API["Express 5 API / Vercel Serverless"]
    API -->|"express-validator, Helmet & Rate Limit"| Routes["Auth / Monitors / Incidents / Dashboard / Cron"]
    Routes -->|"Mongoose ODM (30-day TTL, unique open-incident index)"| DB[("MongoDB Atlas")]
    Routes -->|"Check now / run due checks"| Checker["Checker Service"]
    Scheduler["node-cron (local) / cron-job.org (Vercel)"] -->|"Every minute"| Checker
    Checker -->|"SSRF guard + HTTP GET (10s Timeout)"| Sites["Monitored Websites & APIs"]
    Checker -->|"Save result, open / resolve incident"| DB
```

### Project Structure

```
uptimewatch/
├── package.json                # root scripts: dev, build, test, seed (runs server + client)
├── api/index.js                # Vercel serverless entry (wraps the Express app)
├── vercel.json                 # Vercel build and routing
├── docker-compose.yml          # mongo + api + nginx-served client
├── client/                     # React 19 + Vite frontend
│   ├── nginx.conf, Dockerfile
│   └── src/
│       ├── api.js              # Axios instance, JWT header, error helper
│       ├── AuthContext.jsx     # login state
│       ├── format.js           # date, duration and percentage formatting
│       ├── components/         # Layout, Heartbeat, StatusBadge, MonitorForm, Pagination
│       └── pages/              # AuthPage, Dashboard, Monitors, MonitorDetail, Incidents
└── server/                     # Node.js + Express backend
    ├── Dockerfile, .env.example
    ├── src/
    │   ├── app.js              # Express app (no listen, so tests can import it)
    │   ├── server.js           # entry point: database, scheduler, listen
    │   ├── seed.js             # demo account with 24 h of history
    │   ├── config/             # db.js
    │   ├── models/             # User, Monitor, CheckResult, Incident
    │   ├── routes/             # auth, monitors, incidents, dashboard (+ validation rules)
    │   ├── controllers/        # thin request handlers
    │   ├── services/           # checker.js (checks + incident logic), stats.js (uptime maths)
    │   ├── jobs/               # scheduler.js (node-cron)
    │   ├── middleware/         # auth, validate, errorHandler
    │   └── utils/              # ApiError, urlGuard (SSRF protection)
    └── tests/                  # auth, monitors, checker, urlGuard test suites
```

## API Endpoints

All routes except `/api/health` and `/api/auth/register|login` require `Authorization: Bearer <token>`.

| Method and endpoint | Auth | Description |
|---|---|---|
| `GET /api/health` | Public | API health check |
| `POST /api/auth/register` | Public | Create an account (rate-limited) |
| `POST /api/auth/login` | Public | Sign in and receive a JWT (rate-limited) |
| `GET /api/auth/me` | JWT | Current user profile |
| `GET /api/monitors` | JWT | List the user's monitors with 24 h uptime |
| `POST /api/monitors` | JWT | Create a monitor (validated, SSRF-checked, max 10) |
| `GET /api/monitors/:id` | JWT | One monitor with 24 h / 7 day uptime and average response time |
| `PUT /api/monitors/:id` | JWT | Update, pause or resume (pausing closes an open incident) |
| `DELETE /api/monitors/:id` | JWT | Delete a monitor with its history and incidents |
| `POST /api/monitors/:id/check-now` | JWT | Run a check immediately |
| `GET /api/monitors/:id/checks` | JWT | Check history (`status`, `from`, `to`, `page`, `limit`) |
| `GET /api/incidents` | JWT | Incident list (`status`, `monitor`, `from`, `to`, `page`, `limit`) |
| `GET /api/dashboard` | JWT | Summary, per-monitor status, heartbeat data, recent incidents |

Errors always use one shape: `{ "message": "...", "details": [{ "field": "...", "message": "..." }] }` with a suitable status (400, 401, 404, 409, 500).

## Installation & Running Locally

### Prerequisites

- Node.js 20+
- MongoDB (local instance or a [MongoDB Atlas](https://www.mongodb.com/atlas) connection string)

### 1. Install dependencies

```bash
git clone <your-repo-url>
cd uptimewatch
npm install        # installs the root, server and client packages
```

### 2. Configure environment variables

```bash
cp server/.env.example server/.env      # Windows: copy server\.env.example server\.env
```

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | Long random string used to sign tokens |
| `CLIENT_URL` | Allowed browser origin (default `http://localhost:5173`) |
| `CRON_SECRET` | Secret for `/api/cron/run` (only needed for the serverless deployment) |
| `ALLOW_PRIVATE_URLS` | `false` (default) keeps the SSRF guard on. Set `true` only to monitor local services while developing |

### 3. Run the application

```bash
npm run dev        # API on http://localhost:5000 and React app on http://localhost:5173
```

Optional: `npm run seed` creates a demo account (`demo@uptimewatch.dev` / `Demo@1234`) with 24 hours of history and a sample outage, which is handy for screenshots.

### 4. Run with Docker instead

```bash
docker compose up --build      # then open http://localhost:8080
```

### ### 5. Deploying to Vercel

This repository is pre-configured with [`vercel.json`](https://github.com/amrutags288-hub/UptimeWatch/blob/main/vercel.json) and [`api/index.js`](https://github.com/amrutags288-hub/UptimeWatch/blob/main/api/index.js):

1. Import `amrutags288-hub/UptimeWatch` into Vercel using the **Other** Application Preset.
2. Set `MONGO_URI`, `JWT_SECRET`, `CRON_SECRET`, and `NODE_ENV=production` in Vercel Environment Variables (and allow `0.0.0.0/0` in MongoDB Atlas Network Access).
3. Deploy — Vercel builds `client/dist` and routes `/api/*` to the serverless Express function.
4. Open `https://<your-app>.vercel.app/api/health` to verify the deployment.
5. **Schedule the checks.** Since serverless functions cannot keep `node-cron` running, configure a free external cron service such as [cron-job.org](https://cron-job.org/) to call `https://<your-app>.vercel.app/api/cron/run?key=<CRON_SECRET>` every minute (or use `Authorization: Bearer <CRON_SECRET>` if supported).

## Testing & Known Limitations

### Automated Tests

```bash
npm test
```

Runs 5 test suites (Jest, Supertest, mongodb-memory-server; the first run downloads a MongoDB binary, so internet access is needed). If that download is blocked, set `TEST_MONGO_URI` to an empty, test-only database (PowerShell: `$env:TEST_MONGO_URI="..."`); the tests delete the data in it, so never use a database with real data):

- **auth.test.js:** registration, input validation with field-level errors, duplicate email (409), login, identical 401 message for wrong password and unknown email, route protection.
- **monitors.test.js:** create/list/update/delete, validation of URL, interval, status code and name, malformed ids, strict cross-user isolation, the 10-monitor limit, SSRF blocking.
- **checker.test.js:** successful check, one incident across repeated and concurrent failures, recovery resolving the incident with downtime, timeouts, scheduler selecting only due monitors, pausing closing an incident, dashboard and filter endpoints (HTTP calls mocked).
- **cron.test.js:** the scheduler endpoint is disabled without a secret, rejects wrong secrets, and runs with the right one.
- **urlGuard.test.js:** private, loopback, link-local and public IPv4/IPv6 addresses, unsafe protocols.

Result: all 5 test suites and 43 tests pass.

**Troubleshooting:** the project uses Mongoose 8 (MongoDB driver 6) and `mongodb-memory-server` 10, with the test MongoDB version pinned to 7.0.14 in `server/tests/env.js`. The first run downloads that binary (about 600 MB on Windows) and Jest allows 120 s per test hook, so on a slow connection run it once outside Jest first: `node -e "require('mongodb-memory-server').MongoMemoryServer.create().then(m => m.stop())"` from the `server` folder.

### Known Limitations

- Checks run inside the API process (or via an external trigger when serverless). Overlapping runs from several servers could check a monitor twice; the unique incident index still prevents duplicate incidents.
- In the serverless deployment checking depends on an external scheduler calling `/api/cron/run`; if that job stops, checks stop.
- Up to 3 redirects are followed, and the SSRF guard validates only the original hostname, so a public URL that redirects to an internal address is not blocked.
- Only HTTP GET checks with an exact status-code match; no keyword, SSL-expiry, TCP or ping checks.
- No e-mail or chat alerts; incidents are visible in the app only.
- No refresh tokens or password reset. The JWT lasts 7 days and is stored in `localStorage`.
- Checks run in parallel without a concurrency cap, which is fine for 10 monitors per user but would need batching at scale.
- Check history is kept for 30 days (TTL index) to keep storage small.

## Screenshots & Demonstration

Live Deployment link: https://uptimewatch-ecru.vercel.app/

**1. Login & Authentication**

Users sign in with JWT-based authentication and only see their own monitors.

![Login](docs/screenshots/01-login.png)

**2. User Registration**

New users create an account to get their own isolated monitoring workspace.

![Register](docs/screenshots/02-register.png)

**3. Monitoring Dashboard**

Lists every monitor with its Up/Down status, response time and last-checked time.

![Dashboard](docs/screenshots/03-dashboard.png)

**4. Add Monitor**

Configure the URL, expected status code and check interval for each monitor.

![Add Monitor](docs/screenshots/04-add-monitor.png)

**5. SSRF Protection**

Private and internal addresses (for example `localhost` and `169.254.169.254`) are rejected, and redirects are not followed, so a public URL cannot be used to reach internal hosts.

![SSRF protection](docs/screenshots/05-ssrf-blocked.png)

**6. Monitor Details & Response History**

Shows recent checks and response-time history for a single monitor.

![Monitor details](docs/screenshots/06-monitor-details.png)

**7. Incident Tracking**

An incident opens on the first failed check and resolves automatically when the monitor recovers, with the duration recorded. A unique partial index guarantees at most one open incident per monitor, even when checks overlap.

![Incidents](docs/screenshots/07-incidents.png)

**8. Automated Tests**

Backend tests cover the checker, incident lifecycle and URL guard.

![Tests passing](docs/screenshots/08-tests.png)

## AI Development Experience & Code0 Activities

During development, the Code0 (CodeZero) VS Code extension (`frigga.code0`) was used inside VS Code. _[1 to 2 sentences: how you worked with it, for example "every suggestion was read before approval, checked with git diff, and verified with npm test".]_
**Activity 1: Explaining the Checker and Incident Lifecycle (`server/src/services/checker.js` & `server/src/models/Incident.js`)**

* Task performed using Code0: Asked CodeZero to explain step by step how a check becomes an Up or Down result, when an incident opens and closes, and how the unique partial index prevents two overlapping checks from creating two open incidents, with a short example.
* Suggestions/changes provided: CodeZero read `checker.js` and `Incident.js` and traced the flow. `performRequest` sets `isUp` only when the response status equals `expectedStatus`. `recordResult` then calls `resolveOpenIncident` on Up or `openIncident` on Down. The partial unique index on `{ monitor: 1 }` with `partialFilterExpression: { status: 'open' }` makes a second concurrent create fail with E11000, which `openIncident` catches and ignores. It illustrated this with a 10:00-10:06 timeline. No code was changed.
* Independently verified: Cross-checked the explanation against the referenced lines in `checker.js` and `Incident.js`. Confirmed that relying on the duplicate-key error is what makes overlapping failures safe, rather than a check-then-insert in application code, which would be racy.
* Final outcome: Used as documentation-level understanding of the incident lifecycle; no code changes were needed.

**Activity 2: Closing the Redirect-to-Internal-Address SSRF Gap (`server/src/services/checker.js` & `server/tests/checker.test.js`)**

* Task performed using Code0: Asked CodeZero to review `urlGuard.js` and how `checker.js` uses it with axios, then close the gap described in the README, where a public URL that redirects to an internal address is not blocked, with a minimal change and a test.
* Suggestions/changes provided: CodeZero found that `assertPublicUrl` validates only the initial URL while axios was configured with `maxRedirects: 3`. It changed this to `maxRedirects: 0` so redirects are never followed. It also added a test in `checker.test.js` where a 302 to `http://169.254.169.254/latest/meta-data` yields `isUp: false` and only one `axios.get` call.
* Independently verified: Ran `checker.test.js` and `urlGuard.test.js` (29/29 passing). Compared disabling redirects against validating every redirect hop with `assertPublicUrl`, which needs more code. Noted the trade-off that monitors for sites that legitimately redirect (e.g. http to https) now report Down unless `expectedStatus` is 3xx. Also noted that because axios is mocked, the test alone would not catch the option being reverted, so it should assert that `axios.get` is called with `maxRedirects: 0`.
* Final outcome: Accepted and committed; redirects are no longer followed, so a public URL can no longer be used to reach internal hosts.

**Activity 3: Error Handler and JWT Auth Review (`server/src/middleware/errorHandler.js` & `server/src/middleware/auth.js`)**

* Task performed using Code0: Asked CodeZero to review `errorHandler.js` and `auth.js` for production information leaks and wrong JWT status codes, and to suggest small, safe improvements that keep the `{ message, details }` response shape.
* Suggestions/changes provided: CodeZero flagged that `console.error(err)` logs full stack traces in production and that `err.details` from Mongoose errors could expose field names or values. It proposed logging only the error name in production and normalizing `details` to strings. It judged `auth.js` already safe, since its generic 401 `Invalid or expired token` leaks nothing, and offered an optional split between `TokenExpiredError` and other JWT errors.
* Independently verified: Reviewed the proposed code instead of applying it blindly and found two problems. The optional `auth.js` snippet left a stray `jwt.verify` call outside the `try` block, and collapsing object-valued `details` into a string changes the field's type, which could break clients that expect an array or object. Also judged the timing-probe concern in `auth.js` too weak to act on.
* Final outcome: `auth.js` left unchanged; `errorHandler.js` changes limited to production logging and `details` handling that preserves the `{ message, details }` shape.

