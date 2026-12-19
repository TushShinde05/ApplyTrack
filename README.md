# ApplyTrack - Job Application Management System

ApplyTrack is a full-stack **MERN** web app that helps students, fresh graduates and job seekers keep every job application, interview and follow-up in one place, with a dashboard that shows how the search is going.

> Built as the practical assignment for the Software Developer Intern role at Frigga Cloud Labs.

## The problem it solves

Candidates apply through LinkedIn, Naukri, career pages and referrals. Spreadsheets and notes make it easy to forget where you applied, miss an interview or follow-up date, or lose recruiter details. ApplyTrack stores all of it centrally, lets you search and filter it, and shows live statistics calculated from your own data.

## Features

- **Authentication:** register, log in, log out, JWT sessions, bcrypt-hashed passwords, protected routes, profile update (name, email, password) and account deletion (also deletes the user's applications).
- **Application management:** full create / read / update / delete with a confirmation dialog before deleting. Table and card layouts.
- **Status tracking:** Applied, Shortlisted, Online Assessment, Interview, Selected, Rejected, Withdrawn. Change status from the list or the details page; any order is allowed.
- **Search, filter and sort:** search company/role (debounced), filter by status, job type and application date range, sort by newest, oldest or company name.
- **Interview and follow-up tracking:** multiple rounds per application (name, date, time, online/offline, meeting link, notes), follow-up date, plus an Interviews page with Upcoming / Past tabs.
- **Dashboard:** total, in progress, interviews, offers, rejections, status chart, recent applications and upcoming events. Every number is computed from MongoDB, nothing is hardcoded.
- **Validation and error handling:** validated on both client and server, consistent JSON errors, correct HTTP status codes, no stack traces leaked.
- **UI:** sidebar layout, responsive (desktop, tablet, mobile), loading states, empty states, toast notifications, accessible labels and focus states.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, Recharts, React Hot Toast, plain CSS |
| Backend | Node.js, Express 5, Mongoose, express-validator, bcryptjs, jsonwebtoken, helmet, cors, dotenv |
| Database | MongoDB (local or Atlas) |
| Testing | Jest + Supertest + mongodb-memory-server (API), Vitest (frontend validators) |

## Architecture

```
React (Vite)  --HTTPS/JSON-->  Express REST API  --Mongoose-->  MongoDB
 pages, components,             routes -> validators ->          users
 context, services              controllers -> models            applications (+ interviews[])
```

```
ApplyTrack/
├── backend/
│   ├── config/db.js                 MongoDB connection
│   ├── controllers/                 auth, application, dashboard logic
│   ├── middleware/                  auth (JWT), validators, validate, error handling
│   ├── models/                      User, Application (+ Interview subdocument)
│   ├── routes/                      auth, applications, dashboard
│   ├── scripts/seed.js              optional demo data
│   ├── tests/                       validation, models, full API tests
│   ├── utils/                       constants, ApiError, token helper
│   ├── app.js                       Express app (exported for tests)
│   └── server.js                    entry point
├── frontend/
│   └── src/
│       ├── components/              Layout, ApplicationForm, StatusBadge, charts, dialogs...
│       ├── pages/                   Login, Register, Dashboard, Applications, Add/Edit/Details, Interviews, Profile
│       ├── services/api.js          Axios instance + API functions
│       ├── context/AuthContext.jsx  session state
│       ├── hooks/                   useFetch, useDebounce
│       └── utils/                   constants, validators, formatting
├── screenshots/                     add your screenshots here
└── README.md
```

**Design decisions worth knowing**

- **Ownership is enforced in the query** (`{ _id, userId }`), so another user's record returns 404 rather than leaking its existence.
- **Clients can't set `userId`, timestamps or subdocument ids.** Controllers whitelist the fields they accept.
- **Interviews are embedded subdocuments** because they are always read with their application and never queried alone.
- **Login errors are identical** for unknown email and wrong password.
- **Dates are stored at UTC midnight** and formatted in UTC so a date never shifts by a day across time zones.

## Setup and installation

**Prerequisites:** Node.js 18+ and a MongoDB instance (local install, Docker, or a free MongoDB Atlas cluster).

```bash
git clone <your-repo-url>
cd ApplyTrack

# Backend
cd backend
npm install
cp .env.example .env        # then edit .env (see below)

# Frontend (new terminal)
cd frontend
npm install
```

`backend/.env`

| Variable | Description |
|---|---|
| `PORT` | API port (default `5000`) |
| `MONGO_URI` | e.g. `mongodb://127.0.0.1:27017/applytrack` or your Atlas string |
| `JWT_SECRET` | long random string: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | token lifetime, default `7d` |
| `CLIENT_URL` | allowed frontend origin(s) for CORS, comma-separated |

Quick local MongoDB with Docker: `docker run -d -p 27017:27017 --name mongo mongo:7`

## Running the application

```bash
# Terminal 1 - API on http://localhost:5000
cd backend
npm run dev

# Terminal 2 - frontend on http://localhost:5173
cd frontend
npm run dev
```

Open http://localhost:5173 and register an account. In development, Vite proxies `/api` to the backend, so no frontend env file is needed.

Optional demo data: `cd backend && npm run seed` creates `demo@applytrack.dev` / `demo1234` with sample applications.

## API reference

All responses use `{ "success": true|false, "message": "...", "data": ... }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Register |
| POST | `/api/auth/login` | Log in |
| GET | `/api/auth/me` | Current user |
| PUT | `/api/auth/me` | Update name / email / password |
| DELETE | `/api/auth/me` | Delete account and its applications |
| POST | `/api/applications` | Create application |
| GET | `/api/applications` | List mine. Query: `search`, `status`, `jobType`, `dateFrom`, `dateTo`, `sort` (`newest`/`oldest`/`company`) |
| GET | `/api/applications/:id` | Get one |
| PUT | `/api/applications/:id` | Update (partial; includes `interviews`, `followUpDate`) |
| PATCH | `/api/applications/:id/status` | Change status only |
| DELETE | `/api/applications/:id` | Delete |
| GET | `/api/dashboard/stats` | Counts, distribution, recent applications |
| GET | `/api/dashboard/upcoming` | Upcoming interviews and follow-ups |

Status codes: `200` OK, `201` created, `400` validation/invalid id, `401` unauthenticated, `403` CORS-blocked origin, `404` not found (including other users' records), `409` duplicate email, `500` unexpected error.

## Testing

```bash
cd backend
npm run test:unit   # no database needed: routing, auth guards, request validation, schemas
npm test            # everything, including the full API suite against MongoDB

cd ../frontend
npm test            # validator unit tests
```

`npm test` in the backend starts an in-memory MongoDB with `mongodb-memory-server` (it downloads a MongoDB binary on first run). To use your own database instead: `MONGO_TEST_URI=mongodb://127.0.0.1:27017/applytrack_test npm test` (**that database is wiped between tests**).

The automated API suite maps to the PRD test cases:

| Test case | Covered |
|---|---|
| Register with valid details / existing email | yes |
| Login with correct / incorrect credentials | yes |
| Add valid application / without company name | yes |
| View applications (only own) | yes |
| Edit, delete application | yes |
| Search company, filter by status/type/date, sort | yes |
| Dashboard statistics match stored records | yes |
| Protected API without token | yes |
| Access another user's record | yes |

**Manual checks** worth doing before submitting: go through the workflow in the browser, inspect saved documents in MongoDB Compass, and try the API in Postman/Thunder Client. Record what you actually did in the section below.

> **Honest note on test status:** the no-database suites (routing, auth guards, validation, schemas, frontend validators) were run and pass. The database-backed API suite (`tests/api.test.js`) is included but **has not been executed by the author of this scaffold**, because the build environment could not download a MongoDB binary. Run `npm test` on your machine and fix anything that fails before you submit.

## Deployment

| Part | Platform | Notes |
|---|---|---|
| Database | MongoDB Atlas | Create a free cluster, add a DB user, allow network access, copy the connection string |
| Backend | Render (Web Service) | Root `backend`, build `npm install`, start `npm start`. Set `MONGO_URI`, `JWT_SECRET`, `CLIENT_URL` (your frontend URL) |
| Frontend | Vercel / Netlify | Root `frontend`, build `npm run build`, output `dist`. Set `VITE_API_URL=https://<backend>/api` |

The React app uses client-side routing, so add a rewrite of all paths to `index.html` (Vercel: `vercel.json` with `{"rewrites":[{"source":"/(.*)","destination":"/"}]}`; Netlify: a `_redirects` file with `/* /index.html 200`).

- Live app: _add link_
- API: _add link_

## Screenshots

Add screenshots to the `screenshots/` folder and link them here (or add a short demo video link):

| Screen | File |
|---|---|
| Login / Register | `screenshots/auth.png` |
| Dashboard | `screenshots/dashboard.png` |
| Applications list with filters | `screenshots/applications.png` |
| Add / edit form with validation | `screenshots/form.png` |
| Application details and interviews | `screenshots/details.png` |
| Mobile view | `screenshots/mobile.png` |

Demo video: _add link_

## Known limitations

- No pagination: lists load every application for the user (fine at personal scale).
- No password reset or email verification.
- No rate limiting on auth routes.
- JWT is stored in `localStorage` (simple, but exposed to XSS). An httpOnly cookie would be stronger for production.
- Interview dates are date + `HH:mm` text with no time-zone handling.
- Calendar sync, email reminders, resume upload and AI features are intentionally out of scope.
- Add anything else you find while testing.

## AI development experience (Code0)

> **Fill this section in yourself with what really happened.** The assignment requires using the Code0 VS Code extension and documenting 3-5 genuine activities, and it states that AI-generated code you cannot explain will not count. Do not claim an activity you did not perform. The table below is a template; delete the example hints and replace them with your own notes and screenshots.

### How I used Code0

_Write 3-5 sentences: when you reached for Code0, how you prompted it, what you accepted or rejected, and what you learned._

### Tasks where I used Code0

| # | Task I gave Code0 | How it helped | What I independently verified | Final outcome |
|---|---|---|---|---|
| 1 | _e.g. "Review my folder structure for the Express API"_ | _what it suggested_ | _e.g. checked imports, ran the server_ | _what I kept / changed_ |
| 2 | _e.g. "Create a reusable form component with validation"_ | | _e.g. ran the app, tested each error state_ | |
| 3 | _e.g. "Explain why my aggregation returns wrong counts"_ | | _e.g. reproduced the bug, inspected data in Compass_ | |
| 4 | _optional_ | | | |
| 5 | _optional_ | | | |

### Verification and testing I performed myself

- [ ] Registered, logged in, logged out
- [ ] Created, edited, deleted an application
- [ ] Verified saved documents in MongoDB Compass
- [ ] Tried invalid input and checked messages
- [ ] Tried accessing another user's application
- [ ] Ran `npm test` (backend) and `npm test` (frontend)
- [ ] Checked the app at mobile width

## Author

Tushar Shinde
