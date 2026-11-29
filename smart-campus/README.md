# Smart Campus Management System

A multi-tenant, role-based campus management platform built with React 18, TypeScript, Hono.js, PostgreSQL, and Drizzle ORM. The React portal and Hono API share an institution code (`X-Institute-Code`) so each college's data, branding, and enabled modules stay isolated. Students can view their timetable, transcript, attendance, outstanding invoices, hostel room, and library loans, while faculty, HODs, staff, and admins manage their respective workflows.

## Technology stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, TypeScript, Vite, React Router, Axios, Lucide Icons, `csv-parse` |
| **Backend** | Node.js, Hono.js, TypeScript, Zod validation, JWT (`jsonwebtoken`), `bcryptjs` |
| **Database** | PostgreSQL, Drizzle ORM, Drizzle Kit migrations (`0002_campus_workflows.sql`, `0003_teaching_terms.sql`) |
| **Integrations & Testing** | Gemini API, Supabase Storage, Razorpay Standard Checkout, Signed RFID Webhooks, Vitest + PGlite (`@electric-sql/pglite`) |

## Application structure

The browser opens `/landing` for the public portal, `/login` for sign-in and the role dashboard, and `/admin` for institution setup and settings. React 18, TypeScript and Vite render the UI. Its Axios client sends the selected institution code with API requests and refreshes access tokens. Hono routes call controllers, Zod validates inputs, and services enforce campus and role permissions before Drizzle reads or writes PostgreSQL records.

| Area       | Main API operations under `/api`                                                                                                                                                                    | Records                                                               |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Accounts   | `/auth/register`, `/auth/login`, `/auth/refresh`, `/auth/me`, `/auth/create-user`, `/auth/pending-users`, `/auth/approve-user`, `/auth/import-students`, `/auth/students/:id/badge` | Institutions and users                                                |
| Academics  | `/academic/courses`, `/academic/sections`, `/academic/enrollments`, `/academic/timetable`, `/academic/results`, `/academic/results/me`                                                    | Courses, assigned sections, enrolments, timetables and exam results   |
| Attendance | `/attendance/session`, `/attendance/record`, `/attendance/webhook/rfid`, `/attendance/me`                                                                                                     | Student, class, date, mark and recorder                               |
| Fees       | `/fees/invoice`, `/fees/me`, `/fees/razorpay/create-order`, `/fees/razorpay/verify`                                                                                                           | Invoices, provider references and receipts                            |
| Hostel     | `/campus/hostel/rooms`, `/campus/hostel/allocate`, `/campus/hostel/allocations`                                                                                                                 | Rooms, capacity and allocations                                       |
| Library    | `/campus/library/books`, `/campus/library/issue`, `/campus/library/return`, `/campus/library/my-issues`                                                                                       | Catalogue, available copies and loan history                          |
| Reports    | `/analytics/attendance-trends`, `/analytics/fee-report`, `/analytics/dropout-risk`                                                                                                              | Aggregations over attendance, exams and fees                          |
| Branding   | `/site-config`, `/site-config/setup`, `/site-config/verify-passcode`                                                                                                                            | Institution name, logo, colours, enabled services and academic policy |

A running server lists the full paths and methods at `GET /api`. Managers can reject pending registrations, teachers can correct existing roll-call marks, and settings managers can remove custom public listings. The current API has no permanent deletion operation for an approved student, class attendance record or institution.

**AI assistant.** Signed-in users can ask questions about their institution’s indexed documents. Admins can upload one PDF at a time from the dashboard; PDFs are retained in a private Supabase Storage bucket, and extracted passages and Gemini embeddings are stored in the campus PostgreSQL database with pgvector. Answers include source passages and do not answer when the indexed documents lack evidence. Scanned or password-protected PDFs are not supported; OCR must be done before upload.

## Diagnose a browser connection problem

Use the same origin as the page that failed, e.g. [database readiness](http://localhost:5173/api/health) and [institution configuration](http://localhost:5173/api/site-config?institute=DEFAULT).

| Observation                                    | What to check                                                                    |
| ---------------------------------------------- | -------------------------------------------------------------------------------- |
| Page loads but both API URLs fail              | Start the matching backend, then verify the Vite proxy port.                     |
| Health returns 503 with `migration_required` | The API reached PostgreSQL. Verify the database target and its migrations.       |
| Health succeeds but the wrong campus appears   | Open `/landing?institute=YOUR_CODE` and check the institution code on sign-in. |
| A protected operation returns 403              | Check the account's approval, institution, role and enabled modules.             |

## Run a disposable campus locally

Use Node.js 22 or 24 and npm. From the repository root, run these commands in PowerShell.

```powershell
cd smart-campus/backend
npm.cmd ci
$env:CAMPUS_SETUP_KEY = Read-Host 'Choose a setup key for this local session'
npm.cmd run dev:isolated
```

Open a second terminal in the repository root.

```powershell
cd smart-campus/frontend
npm.cmd ci
npm.cmd run dev
```

Open the Vite URL, usually [localhost on port 5173](http://localhost:5173). Choose **Institution settings**, enter an institution code and the setup key, and create the first administrator. After setup, sign in with that administrator’s email and password. A link such as `/landing?institute=ENG` opens a specific college’s public portal.

Isolated mode runs an in-memory PostgreSQL engine with pgvector on the loopback interface. Its accounts and records last for the lifetime of the API process. The regular backend uses `SUPABASE_DATABASE_URL` when set; otherwise, it uses `DATABASE_URL`. This lets a hosted Supabase database be the active store while retaining a local PostgreSQL URL as a fallback.

To try the assistant locally, set `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_SECRET_KEY` in the backend environment, and create the private `campus-pdfs` bucket in Supabase. Isolated mode is for temporary development: database records and vector indexes disappear when the backend stops even though the original PDFs remain in Supabase. Use persistent PostgreSQL for a live deployment.

## Run with persistent PostgreSQL

1. Install PostgreSQL with pgcrypto available to that server. Back up the campus database before upgrading. The migration account needs permission to enable pgcrypto.
2. In `backend`, copy `.env.example` to `.env` for a new installation. Set `SUPABASE_DATABASE_URL` to the Supabase PostgreSQL URI (use `sslmode=require&uselibpqcompat=true` for a direct connection); keep `DATABASE_URL` for local fallback if needed. Set `CAMPUS_SETUP_KEY` and two distinct random secrets of at least 32 characters for `JWT_SECRET` and `REFRESH_TOKEN_SECRET`. To enable the assistant, set `CAMPUS_AI_ENABLED=true`, `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_SECRET_KEY`. Create a **private** Supabase Storage bucket named `campus-pdfs` (or set `SUPABASE_STORAGE_BUCKET` to its name). Keep database credentials, the Supabase secret key, and Gemini key on the backend only. Review current [Supabase plan limits](https://supabase.com/pricing) and [Gemini API usage limits](https://ai.google.dev/gemini-api/docs/rate-limits); free quotas and terms can change. Protect the setup key as an operator credential. Existing administrators can manage their own institutions after setup.
3. From `backend`, run `npm run dev`. Its `predev` hook applies any pending migrations to `SUPABASE_DATABASE_URL` when set, otherwise to `DATABASE_URL`; already-applied migrations are not repeated. For production, apply migrations during deployment, then run `npm run build` and `npm start`.
4. From `frontend`, run `npm run dev` or build with `npm run build`. Serve the production bundle with SPA routing and forward `/api` to the backend. For separate origins, set `VITE_API_URL` at frontend build time and list the browser origins in the backend’s `CORS_ORIGINS`.

Legacy upgrades preserve document text. The migrations associate identifiable legacy records with their institution and reconcile room and book counters. Ambiguous tenant ownership, duplicate active records or impossible stock counts require reconciliation before migration can finish. Existing users sign in again to receive the new audience-scoped tokens.

The assistant accepts one PDF per upload, up to 10 MB and 120,000 characters of extractable text. The original PDF is stored in Supabase; extracted passages and vectors are stored in PostgreSQL. The backend sends extracted passages and questions to the Gemini API. Migration to Gemini clears vectors created by the previous embedding provider; admins can reindex preserved text from the **AI documents** dashboard tab.

## Campus operations

| Role    | Dashboard responsibilities                                                                                                                                             |
| ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Admin   | Approvals, user creation, CSV import, badge assignment, courses, sections, scheduling, enrolment, results, billing, hostel allocation, library, analytics and settings |
| HOD     | Department approvals, account creation, imports, badge assignment, department timetables and academic analytics                                                        |
| Teacher | Assigned classes, roster roll-call and examination marks                                                                                                               |
| Faculty | Course creation, assigned classes and marks, circulation and assigned-section analytics                                                                                |
| Student | Own timetable, results, attendance, fees and receipts, hostel allocation, catalogue and borrowing history                                                              |
| Staff   | Catalogue, book issues and returns                                                                                                                                     |

Module settings also apply to API requests. Account management and institution setup remain available to their authorised roles.

**Attendance and grading.** Each class has a weekday, time and room. Sections can specify exact term dates, including terms spanning calendar years. Omitting both dates uses the selected calendar year. Roll-call and RFID write to the same student, timetable entry and class date. Manual marks take precedence over repeated scans. Attendance below 75% is flagged before rounding. By default late counts as present, excused sessions are excluded, and the exam pass mark is 40%. Administrators can change these settings and the letter-grade bands. The risk report checks overall counted attendance and mean exam score in the advisor’s scope, and identifies the reason for each flag.

**CSV import.** Supply the case-sensitive headers `fullName,email`. Optional headers are `department,studentId,rfidCardId,password`. The import accepts up to 500 students per file, supports quoted CSV fields and commits all rows together. When a password is omitted, the importer receives a unique initial password for that student on the success screen.

## External integrations

**Razorpay.** Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` on the API. Use test-mode credentials for a sandbox checkout and enable automatic capture in the provider account. The browser receives the public key ID and a server-created order. Payment verification checks the signature against the saved order and confirms the captured amount, currency and payment ID with Razorpay before producing a receipt. [Razorpay Standard Checkout](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/)

**RFID.** Set `RFID_READERS_JSON` to an object keyed by reader ID. Each entry contains `instituteCode`, a unique `secret` of at least 16 characters, and an optional `roomNumber`. Assign the badge to a student under **People**. The student’s roll number is used when a separate badge ID has not been assigned.

A reader sends a JSON body containing `studentCardId` and an ISO 8601 `timestamp` with an offset to `POST /api/attendance/webhook/rfid`. Set `X-Reader-Id` and `X-Signature` to the reader ID and the hex HMAC-SHA256 of the exact request body using the reader’s secret. Use HTTPS outside localhost. The API accepts scans within five minutes of server time, converts them to the institution’s time zone, and requires one matching enrolled class. A signed `sectionId` may narrow the match.

## Verification

- **Automated Backend Suite (`npm test` in `smart-campus/backend`):** Vitest tests across 6 files (`tests/all_modules.test.ts`, `tests/multi_tenancy.test.ts`, `tests/auth.test.ts`, `src/tests/auth.test.ts`, `src/tests/attendance.test.ts`, `src/tests/fees.test.ts`) run real Drizzle migrations against isolated PostgreSQL (PGlite) instances. External Razorpay and Gemini calls are mocked in tests.
- **Production Builds (`npm run build`):** Both `smart-campus/backend` (`tsc`) and `smart-campus/frontend` (`tsc && vite build`) compile cleanly.
- **Browser Walkthrough:** Verified in Chrome across all six role dashboards (`Admin`, `HOD`, `Teacher`, `Faculty`, `Student`, `Staff`) and `/admin` institution settings with zero console errors, covering institution setup, student registration/approval/rejection, CSV import, class scheduling, roll-call and corrections, invoices, room allocation, library circulation, and branding. Live Razorpay payment capture and physical RFID hardware require separate integration checks.
