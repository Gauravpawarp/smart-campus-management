# 🎓 Smart Campus Management System

An end-to-end, enterprise-grade campus management platform built with **React**, **Vite**, **Hono.js**, **Drizzle ORM**, **PostgreSQL**, and **TypeScript**. The application features role-based access control, academic scheduling, attendance tracking with hardware RFID webhooks, Razorpay online fee payments, hostel and library allocations, executive analytics, AI-powered campus chatbot, and a fully configurable branding system for institutional white-labelling.

---

## 🛠️ Tech Stack Overview

| Component | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend UI** | React 18, TypeScript, Vite | Fast, responsive Single Page Application (SPA) |
| **Styling & Icons** | Custom CSS (Glassmorphism), Lucide React | Modern clean white-minimalist responsive interface |
| **HTTP Client** | Axios | Interceptor-driven API communication & token refresh |
| **Backend Server** | Hono.js, Node.js | Ultra-fast TypeScript web API framework |
| **Database & ORM** | PostgreSQL, Drizzle ORM | Type-safe schema, migrations, and query builder |
| **Validation & Auth** | Zod, JWT, bcryptjs | Schema validation, password hashing, signed JWTs |
| **Testing** | Vitest | Backend unit and integration test runner (30 tests) |
| **Dev Tools** | tsx, drizzle-kit, cross-env | Live reload, migration CLI, env var portability |

---

## 📁 Repository Structure

```text
Smart Campus Management/
├── smart-campus/
│   ├── backend/
│   │   ├── src/
│   │   │   ├── app.ts                 # Hono app setup & CORS configuration
│   │   │   ├── index.ts               # HTTP server entry point
│   │   │   ├── controllers/           # Request controllers for all modules
│   │   │   ├── db/
│   │   │   │   ├── client.ts          # PostgreSQL pool connection & Drizzle client
│   │   │   │   ├── schema.ts          # All 15 table definitions & pgvector custom types
│   │   │   │   ├── generate.ts        # Wrapper script: drizzle-kit generate with error handling
│   │   │   │   ├── run_migrations.ts  # Migration runner (used by db:migrate & db:push)
│   │   │   │   ├── clear_data.ts      # Destructive wipe of all tables (used by db:clear)
│   │   │   │   └── migrations/        # Auto-generated SQL migration files
│   │   │   ├── middleware/            # JWT auth & global error middleware
│   │   │   ├── routes/                # Module API route definitions (9 route files)
│   │   │   ├── services/              # Business logic & database operations
│   │   │   └── tests/                 # Unit tests (auth, attendance, fees)
│   │   ├── tests/                     # Integration tests (auth, all_modules, multi_tenancy)
│   │   ├── drizzle.config.ts          # Drizzle Kit configuration
│   │   └── package.json
│   └── frontend/
│       ├── src/
│       │   ├── api/                   # Axios client with JWT auto-refresh
│       │   ├── components/            # Navbar, AiChatWidget, landing/ sections, ui/ effects
│       │   ├── context/               # AuthContext & SiteConfigContext state management
│       │   ├── pages/
│       │   │   ├── LandingPage.tsx    # Configurable public landing page
│       │   │   ├── LoginPage.tsx      # Portal login
│       │   │   ├── DashboardPage.tsx  # Role-based dashboard (all six roles)
│       │   │   └── DevAdminPage.tsx   # Institution setup & branding admin panel
│       │   └── index.css              # Custom design system (white-minimalist theme)
└── README.md
```

---

## 🧩 Module-by-Module Explanation & Working

### 🔐 Module 1: Authentication & Role-Based Access Control (RBAC)

- **Explanation**: Manages user onboarding, login, token renewal, and permission enforcement across six roles: **Admin**, **HOD**, **Teacher**, **Faculty**, **Student**, and **Staff**.
- **How it Works**:
  1. **Registration & Password Hashing**: Users register via `/api/auth/register`. Passwords are hashed with `bcryptjs` (salt rounds: 10) before storage.
  2. **JWT Issuance**: On login, the server returns a signed JWT access token and user profile.
  3. **Approval Workflow**: Non-admin registrations create users with `isApproved: false`. Admins or HODs approve them before login is allowed.
  4. **Middleware Enforcement**: `authMiddleware()` inspects `Authorization: Bearer <token>` headers, decodes claims, and validates role access.
  5. **Frontend Token Refresh**: The Axios interceptor detects `401 Unauthorized` and automatically retries with renewed credentials.
- **Database Tables**: `users` (`id`, `email`, `passwordHash`, `fullName`, `role`, `department`, `studentId`, `employeeId`, `isApproved`).
- **API Endpoints**:
  - `POST /api/auth/register` — User registration
  - `POST /api/auth/login` — Login & token issuance
  - `POST /api/auth/refresh` — Renew access token
  - `GET /api/auth/me` — Fetch authenticated user profile
  - `GET /api/auth/departments` — List available departments
  - `GET /api/auth/pending-users` — List unapproved users (Admin/HOD)
  - `POST /api/auth/approve-user` — Approve or reject a user (Admin/HOD)
  - `POST /api/auth/create-user` — Direct user creation (Admin/HOD)
  - `POST /api/auth/import-students` — CSV bulk student import (Admin/HOD)

### 🩺 API Health

- `GET /api/health` — Server health check with system metadata

---

### 📚 Module 2: Academic & Curriculum Management

- **Explanation**: Manages courses, section timetables, student enrollments, and exam grade reporting.
- **How it Works**:
  1. **Course Registry**: Admins/Faculty create courses with codes, credit hours, and department assignments.
  2. **Section Timetables**: Faculty are assigned to course sections with room numbers, days, and times.
  3. **Student Enrollments**: Students are linked to course sections.
  4. **Exams & Grades**: Faculty submit scores; the system calculates letter grades and produces student transcripts.
- **Database Tables**: `courses`, `sections`, `enrollments`, `timetables`, `exam_results`.
- **API Endpoints**:
  - `GET /api/academic/courses` — List courses
  - `POST /api/academic/courses` — Create course (Admin/Faculty)
  - `GET /api/academic/timetable` — Get section timetable
  - `POST /api/academic/results` — Publish exam results (Admin/Faculty)
  - `GET /api/academic/results/me` — Student grades

---

### ⏱️ Module 3: Student Attendance Tracking

- **Explanation**: Dual-mode attendance: manual faculty roll-call and automated hardware RFID webhook logging.
- **How it Works**:
  1. **Faculty Roll-Call**: Faculty select a section and submit daily attendance (`present`, `absent`, `late`, `excused`).
  2. **Hardware RFID Integration**: IoT campus turnstiles send badge scans to `/api/attendance/webhook/rfid`, automatically mapping to active timetable entries.
  3. **Metrics**: Computes per-course percentage summaries and flags low attendance.
- **Database Tables**: `attendance` (`id`, `studentId`, `sectionId`, `date`, `status`, `recordedBy`).
- **API Endpoints**:
  - `POST /api/attendance/record` — Faculty roll-call
  - `POST /api/attendance/webhook/rfid` — RFID scanner webhook
  - `GET /api/attendance/me` — Student attendance logs

---

### 💳 Module 4: Fee & Financial Operations

- **Explanation**: Handles student fee billing, due date tracking, payment history, and Razorpay online payment integration.
- **How it Works**:
  1. **Invoice Generation**: Admins issue fee invoices (`pending` status).
  2. **Razorpay Order**: When a student pays online, the backend creates a Razorpay payment order.
  3. **Payment Verification**: Upon success, payment signatures are verified; status flips to `paid` with timestamps.
- **Database Tables**: `fees` (`id`, `studentId`, `title`, `amount`, `dueDate`, `status`, `razorpayOrderId`, `razorpayPaymentId`, `paidAt`).
- **API Endpoints**:
  - `GET /api/fees/me` — View student invoices
  - `POST /api/fees/invoice` — Create fee invoice (Admin)
  - `POST /api/fees/razorpay/create-order` — Create Razorpay order
  - `POST /api/fees/razorpay/verify` — Verify payment signature

---

### 🏢 Module 5: Hostel & Residential Management

- **Explanation**: Controls hostel room inventory, real-time occupancy tracking, and student room allocations.
- **How it Works**:
  1. **Room Setup**: Admins define blocks, room numbers, and capacities.
  2. **Allocation Engine**: Students are assigned to available rooms; `occupiedCount` auto-increments.
  3. **Capacity Guard**: Validates `occupiedCount < capacity` before confirming allocations.
- **Database Tables**: `hostel_rooms`, `hostel_allocations`.
- **API Endpoints**:
  - `GET /api/campus/hostel/rooms` — List hostel room status
  - `POST /api/campus/hostel/allocate` — Allocate room (Admin)

---

### 📖 Module 6: Digital Library Management

- **Explanation**: Catalogs library books, tracks copy availability, and manages issue/return cycles.
- **How it Works**:
  1. **Cataloging**: Admins add books with title, author, ISBN, and copy counts.
  2. **Issuing**: Staff issue books to users; `availableCopies` decrements and a due date is set.
  3. **Returns**: `returnedAt` is stamped; `availableCopies` increments.
- **Database Tables**: `library_books`, `library_issues`.
- **API Endpoints**:
  - `GET /api/campus/library/books` — Search catalog
  - `GET /api/campus/library/my-issues` — View personal issued books
  - `POST /api/campus/library/issue` — Issue book (Admin/Faculty)

---

### 🤖 Module 7: AI Campus Assistant (RAG & Vector Search)

- **Explanation**: Natural language virtual assistant for querying campus rules, course info, and timetables.
- **How it Works**:
  1. **Document Embedding**: Admins index policy documents; texts are embedded into vector representation stored in `ai_embeddings`.
  2. **Cosine Similarity Search**: User queries hit `/api/ai/chat` — the system finds the most contextually similar stored chunks.
  3. **RAG Response**: Retrieved context is used to compose an accurate, grounded answer.
- **Database Tables**: `ai_embeddings` (`id`, `sourceModule`, `sourceId`, `title`, `content`, `embedding`).
- **API Endpoints**:
  - `POST /api/ai/chat` — Query the AI assistant
  - `POST /api/ai/index` — Index a document (Admin)

---

### 📊 Module 8: Executive Analytics & Dropout Risk Engine

- **Explanation**: Aggregates campus data for executive dashboards and flags students at academic dropout risk.
- **How it Works**:
  1. **Attendance Trends**: Section roll-call aggregates produce trend reports.
  2. **Financial Telemetry**: Summarises total paid vs. pending revenue.
  3. **Predictive Risk**: Students with attendance <75% and/or low exam scores are flagged for advisors.
- **Database Tables**: Aggregates from `users`, `attendance`, `fees`, `exam_results`.
- **API Endpoints**:
  - `GET /api/analytics/attendance-trends` — Attendance analytics (Admin/Faculty)
  - `GET /api/analytics/fee-report` — Financial report (Admin)
  - `GET /api/analytics/dropout-risk` — Dropout risk report (Admin/Faculty)

---

### ⚙️ Module 9: Site Configuration & Branding (Admin Setup)

- **Explanation**: Enables institution-specific branding, hero text, module toggles, and master passcode — applied globally to the public landing page without a deploy.
- **How it Works**:
  1. **First-Run Setup**: On fresh install, the admin setup wizard collects institution name, logo, color scheme, and enabled modules.
  2. **Persisted Config**: A single row in `site_config` drives the public landing page and login portal branding.
  3. **Live Updates**: Changes are reflected immediately across the platform.
- **Database Tables**: `site_config` (`id`, `systemName`, `systemTagline`, `logoUrl`, `heroBadgeText`, `heroTitleMain`, `heroTitleHighlight`, `heroSubtitle`, `primaryColor`, `accentColor`, `fontFamily`, `masterPasscode`, `modulesJson`, `isConfigured`).
- **API Endpoints**:
  - `GET /api/site-config` — Fetch current branding config (public)
  - `POST /api/site-config` — Create/update site config (Admin)

---

## 🛠️ Setup & Installation

### 1. Prerequisites

- **Node.js**: v18+ or v20+
- **PostgreSQL**: v14+

### 2. Clone the Repository

```bash
git clone <your-repo-url>
cd "Smart Campus Management"
```

### 3. Backend Environment Setup

Create `.env` inside `smart-campus/backend/`:

```env
PORT=3000
DATABASE_URL=postgres://postgres:yourpassword@localhost:5432/svcet_db
JWT_SECRET=your_super_secret_jwt_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
OPENAI_API_KEY=your_openai_api_key
```

### 4. Frontend Environment Setup

Create `.env` inside `smart-campus/frontend/`:

```env
VITE_API_URL=http://localhost:3000/api
```

### 5. Database Setup

Create the PostgreSQL database:

```sql
CREATE DATABASE svcet_db;
```

### 6. Install Dependencies & Run Migrations

```bash
# Backend
cd smart-campus/backend
npm install

# Generate migration files from schema (only needed after schema changes)
npm run db:generate

# Apply migrations to the database
npm run db:migrate

# Frontend
cd ../frontend
npm install
```

### 7. Start Development Servers

```bash
# Terminal 1 — Backend API (http://localhost:3000)
cd smart-campus/backend
npm run dev

# Terminal 2 — Frontend Client (http://localhost:5173)
cd smart-campus/frontend
npm run dev
```

---

## 🗄️ Database CLI Commands

All commands run from `smart-campus/backend/`:

| Command | Description | Output |
| :--- | :--- | :--- |
| `npm run db:generate` | Generate new SQL migration from `schema.ts` changes | `✅ Schema generation successful!` |
| `npm run db:migrate` | Apply pending migrations to the database | `✅ Database migration successful!` |
| `npm run db:push` | Push schema to the database (uses migrations) | `✅ Database schema push successful!` |
| `npm run db:studio` | Open Drizzle Studio GUI for the database | Opens browser UI |
| `npm run db:clear` | **Danger** — truncate all tables (institutions, users & module data) | `✅ Database cleared successfully!` |

> **Note**: `db:push` and `db:migrate` both use the safe Drizzle migration runner (`run_migrations.ts`) — not `drizzle-kit push` — to prevent PostgreSQL primary key constraint conflicts on existing databases.

---

## 🧪 Running Tests

```bash
cd smart-campus/backend
npm test
```

**Expected output:**
```
Test Files  6 passed (6)
     Tests  30 passed (30)
```

Test coverage includes:
- `src/tests/auth.test.ts` — JWT signing, bcrypt hashing, role-based approval logic (4 tests)
- `src/tests/attendance.test.ts` — Attendance status validation (3 tests)
- `src/tests/fees.test.ts` — Fee status transitions (2 tests)
- `tests/auth.test.ts` — Auth & health route integration tests (6 tests)
- `tests/all_modules.test.ts` — End-to-end module suite covering login, registration, HOD workflows, CSV bulk import (9 tests)
- `tests/multi_tenancy.test.ts` — Tenant isolation, shared-email registration, site-config passcode security (6 tests)

> **Note**: Two `multi_tenancy.test.ts` cases expect a configured site whose master passcode is `12345`. On a freshly cleared database, complete the `/admin` setup wizard with that passcode before running the full suite.

---

## 🔑 First-Run Access

Migrations create the schema only — no user accounts are auto-seeded. To get started:

1. Run `npm run db:migrate` to create all tables.
2. Open the portal (`/login` on the frontend) and **register as Admin** — the first admin of an institution is auto-approved; every other role stays `isApproved: false` until an Admin or HOD approves them.
3. Visit `/admin` to complete the institution setup wizard (name, logo, theme colors, and master passcode).

Legacy demo accounts from earlier builds (valid only if created manually):

| Role | Email | Password |
| :--- | :--- | :--- |
| Admin | `admin@smartcampus.edu` | `admin123` |
| Student | `student@smartcampus.edu` | `student123` |
