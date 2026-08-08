# 🎓 Smart Campus Management System

An end-to-end, enterprise-grade campus management platform built with **React**, **Vite**, **Hono.js**, **Drizzle ORM**, **PostgreSQL (`pgvector`)**, and **TypeScript**. The application features role-based access control, academic scheduling, attendance tracking with hardware RFID webhooks, Razorpay online fee payments, hostel and library allocations, executive analytics, and an AI-powered campus chatbot.

---

## 🛠️ Tech Stack Overview

| Component                   | Technology                               | Purpose                                                       |
| :-------------------------- | :--------------------------------------- | :------------------------------------------------------------ |
| **Frontend UI**       | React 18, TypeScript, Vite               | Fast, responsive Single Page Application (SPA)                |
| **Styling & Icons**   | Custom CSS (Glassmorphism), Lucide React | Modern dark/light responsive interface design                 |
| **HTTP Client**       | Axios                                    | Interceptor-driven API communication & token refresh handling |
| **Backend Server**    | Hono.js, Node.js                         | Ultra-fast TypeScript web API framework                       |
| **Database & ORM**    | PostgreSQL, Drizzle ORM                  | Type-safe database schema and query builder                   |
| **Vector Storage**    | `pgvector` extension                   | Vector embedding storage for AI RAG pipelines                 |
| **Validation & Auth** | Zod, JWT, bcryptjs                       | Schema validation, password encryption, and session JWTs      |
| **Testing**           | Vitest                                   | Backend unit and integration testing runner                   |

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
│   │   │   │   └── schema.ts          # Database tables & pgvector custom types
│   │   │   ├── middleware/            # Auth JWT & global error middleware
│   │   │   ├── routes/                # Module API route definitions
│   │   │   └── services/              # Business logic & database operations
│   │   ├── tests/                     # Integration tests (13 passing tests)
│   │   └── package.json
│   └── frontend/
│       ├── src/
│       │   ├── api/                   # Axios client with JWT auto-refresh
│       │   ├── components/            # UI components (Navbar, AiChatWidget)
│       │   ├── context/               # AuthContext state management
│       │   ├── pages/                 # DashboardPage, LoginPage
│       │   └── index.css              # Custom design system
└── README.md                          # Project documentation
```

---

## 🧩 Module-by-Module Explanation & Working

### 🔐 Module 1: Authentication & Role-Based Access Control (RBAC)

- **Explanation**: Manages user onboardings, login authentications, token renewals, and permission security across three core roles: **Admin**, **Faculty**, and **Student**.
- **How it Works**:
  1. **Registration & Password Hashing**: Users register at `/api/auth/register`. Passwords are encrypted using `bcryptjs` before persisting in the `users` table.
  2. **JWT Issuance**: Upon authentication (`/api/auth/login`), the server generates signed JWT Access Tokens and Refresh Tokens.
  3. **Middleware Enforcement**: The `authMiddleware()` inspects incoming Bearer headers, decodes claims, and validates user roles (`admin`, `faculty`, `student`).
  4. **Frontend Token Refresh**: The frontend Axios interceptor detects `401 Unauthorized` responses and automatically attempts token renewal via `/api/auth/refresh`.
- **Department Flow**: Registration supports predefined departments plus an `Other` option. New department values are saved with the user and reused in the dropdown through `/api/auth/departments`.
- **Database Schema**: `users` (`id`, `email`, `passwordHash`, `fullName`, `role`, `department`, `studentId`, `employeeId`).
- **API Endpoints**:
  - `POST /api/auth/register` - User registration
  - `POST /api/auth/login` - User login
  - `POST /api/auth/refresh` - Refresh access token
  - `GET /api/auth/me` - Fetch authenticated user profile
  - `GET /api/auth/departments` - Fetch the available department list

### 🩺 API Status & Health

- `GET /` - Minimal API status response
- `GET /api` - Minimal API status response
- `GET /health` - Minimal API status response
- `GET /api/health` - Dedicated health route response

---

### 📚 Module 2: Academic & Curriculum Management

- **Explanation**: Manages departmental course registries, section timetables, student enrollments, and exam grade reporting.
- **How it Works**:
  1. **Course Registry**: Admins and Faculty register courses with course codes, credit hours, and department details (`courses` table).
  2. **Section Timetables**: Assigns faculty members to course sections along with classroom numbers, days of the week, and start/end times (`sections` & `timetables` tables).
  3. **Student Enrollments**: Links students to course sections (`enrollments` table).
  4. **Exams & Transcripts**: Faculty submit midterm/final exam scores (`exam_results` table). The system calculates letter grades and generates student transcripts.
- **Database Schema**: `courses`, `sections`, `enrollments`, `timetables`, `exam_results`.
- **API Endpoints**:
  - `GET /api/academic/courses` - List courses
  - `POST /api/academic/courses` - Create new course (Admin/Faculty)
  - `GET /api/academic/timetable` - Get section timetable
  - `POST /api/academic/results` - Publish exam results (Admin/Faculty)
  - `GET /api/academic/results/me` - Get student grades (Student)

---

### ⏱️ Module 3: Student Attendance Tracking System

- **Explanation**: Provides dual-mode attendance tracking: manual roll-call for faculty and automated hardware RFID turnstile logging.
- **How it Works**:
  1. **Faculty Roll-Call**: Faculty select a section and log daily attendance statuses (`present`, `absent`, `late`, `excused`) via `/api/attendance/record`.
  2. **Hardware RFID Integration**: IoT campus entry turnstiles and biometric scanners send badge scans to `/api/attendance/webhook/rfid`. The webhook maps the RFID ID to a student, identifies active class timetables, and logs attendance automatically.
  3. **Metrics Calculation**: Computes real-time percentage summaries per course and flags low attendance.
- **Database Schema**: `attendance` (`id`, `studentId`, `sectionId`, `date`, `status`, `recordedBy`).
- **API Endpoints**:
  - `POST /api/attendance/record` - Faculty roll-call submission
  - `POST /api/attendance/webhook/rfid` - Hardware RFID scanner webhook
  - `GET /api/attendance/me` - Fetch student attendance logs

---

### 💳 Module 4: Fee & Financial Operations

- **Explanation**: Handles student fee billing, due date tracking, payment histories, and Razorpay online payment gateway integration.
- **How it Works**:
  1. **Invoice Generation**: Admins issue fee invoices for tuition, hostel, or lab fees (`fees` table with status `pending`).
  2. **Razorpay Payment Order**: When a student selects "Pay Online", the backend initializes a payment order via `/api/fees/razorpay/create-order`.
  3. **Payment Verification**: Upon completion on the frontend, payment signatures are verified at `/api/fees/razorpay/verify`. Once verified, status switches to `paid` with `razorpayPaymentId` and `paidAt` timestamps.
- **Database Schema**: `fees` (`id`, `studentId`, `title`, `amount`, `dueDate`, `status`, `razorpayOrderId`, `razorpayPaymentId`, `paidAt`).
- **API Endpoints**:
  - `GET /api/fees/me` - View student fee invoices
  - `POST /api/fees/invoice` - Create fee invoice (Admin)
  - `POST /api/fees/razorpay/create-order` - Create Razorpay order
  - `POST /api/fees/razorpay/verify` - Verify Razorpay payment signature

---

### 🏢 Module 5: Hostel & Residential Management

- **Explanation**: Controls hostel building inventory, room capacities, real-time room occupancies, and student room allocations.
- **How it Works**:
  1. **Room Setup**: Admins define hostel blocks, room numbers, and room capacities (`hostel_rooms` table).
  2. **Allocation Engine**: Admins assign students to available rooms (`hostel_allocations` table). Each assignment automatically increments `occupiedCount`.
  3. **Capacity Guard**: System validates `occupiedCount < capacity` prior to confirming new room allocations to prevent overbooking.
- **Database Schema**: `hostel_rooms`, `hostel_allocations`.
- **API Endpoints**:
  - `GET /api/campus/hostel/rooms` - List hostel room status
  - `POST /api/campus/hostel/allocate` - Allocate room to student (Admin)

---

### 📖 Module 6: Digital Library Management System

- **Explanation**: Catalogs library books, tracks physical copy availability, and manages book issues/returns for campus users.
- **How it Works**:
  1. **Cataloging**: Admins add books specifying title, author, ISBN, and total copies (`library_books` table).
  2. **Issuing Books**: Staff issue books to students/faculty (`/api/campus/library/issue`). The system creates a `library_issues` record with a return due date and decrements `availableCopies`.
  3. **Returns**: Upon return, `returnedAt` is timestamped and `availableCopies` increments.
- **Database Schema**: `library_books`, `library_issues`.
- **API Endpoints**:
  - `GET /api/campus/library/books` - Search library catalog
  - `GET /api/campus/library/my-issues` - View personal issued books
  - `POST /api/campus/library/issue` - Issue book (Admin/Faculty)

---

### 🤖 Module 7: AI Campus Assistant (RAG & Vector Search)

- **Explanation**: Virtual assistant enabling students and staff to query campus rules, course details, and timetables in natural language.
- **How it Works**:
  1. **Document Embedding**: Admins index policy documents (`/api/ai/index`). Texts are converted into 1536-dimensional vector embeddings stored in PostgreSQL using the `pgvector` custom column (`ai_embeddings` table).
  2. **Cosine Similarity Search**: When a query hits `/api/ai/chat`, vector cosine similarity retrieves context chunks matching the query prompt.
  3. **RAG Response**: Combines retrieved context chunks to generate an accurate answer for the user.
- **Database Schema**: `ai_embeddings` (`id`, `sourceModule`, `sourceId`, `title`, `content`, `embedding` vector(1536)).
- **API Endpoints**:
  - `POST /api/ai/chat` - Query AI campus assistant
  - `POST /api/ai/index` - Index document into vector database (Admin)

---

### 📊 Module 8: Executive Analytics & Dropout Risk Engine

- **Explanation**: Aggregates campus operations data to produce executive reports and detect students at risk of academic dropout.
- **How it Works**:
  1. **Attendance Trends**: Aggregates section roll-call logs to monitor attendance trends (`/api/analytics/attendance-trends`).
  2. **Financial Telemetry**: Summarizes total paid vs. pending revenue metrics (`/api/analytics/fee-report`).
  3. **Predictive Risk Detection**: Identifies students with low attendance (<75%) and low exam scores to generate risk flags for academic advisors (`/api/analytics/dropout-risk`).
- **Database Schema**: Aggregates across `users`, `attendance`, `fees`, and `exam_results`.
- **API Endpoints**:
  - `GET /api/analytics/attendance-trends` - Attendance trend analytics (Admin/Faculty)
  - `GET /api/analytics/fee-report` - Financial fee report (Admin)
  - `GET /api/analytics/dropout-risk` - Academic dropout risk report (Admin/Faculty)

---

## 🛠️ Setup & Installation

### 1. Prerequisites

- **Node.js**: v18+ or v20+
- **PostgreSQL**: v14+ with `pgvector` extension enabled

### 2. Environment Setup

Create `.env` inside `smart-campus/backend/` from the provided template:

```env
PORT=3000
DATABASE_URL=postgres://postgres:admin1234@localhost:5432/svcet_db
JWT_SECRET=super_secret_jwt_key
RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
OPENAI_API_KEY=your_openai_api_key
```

Or copy `smart-campus/backend/.env.example` and update the values.

### 3. Start PostgreSQL locally

Install and start PostgreSQL on your machine, then create the database and enable the `pgvector` extension.

```sql
CREATE DATABASE svcet_db;
\c svcet_db
CREATE EXTENSION IF NOT EXISTS vector;
```

If you are on Windows, you can run those commands from `psql` after installing PostgreSQL and `pgvector`.

Create `.env` inside `smart-campus/frontend/`:

```env
VITE_API_URL=http://localhost:3000/api
```

### 4. Run Development Commands

```Shell
# Install backend dependencies & push database schema
cd smart-campus/backend
npm install
npm run db:migrate

# Install frontend dependencies
cd ../frontend
npm install

# Start Backend API (http://localhost:3000)
cd ../backend
npm run dev

# Start Frontend Client (http://localhost:5173)
cd ../frontend
npm run dev
```

### 5. Running Backend Tests

```bash
cd smart-campus/backend
npm test
```
