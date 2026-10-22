# 🎓 Smart Campus Management System

> **A modern, full-stack, enterprise-grade educational ERP and campus administration platform built with React, Vite, Hono.js, Drizzle ORM, PostgreSQL, and TypeScript.**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.7.3-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![React](https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.1.0-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Hono.js](https://img.shields.io/badge/Hono.js-4.7.2-E36002?logo=hono&logoColor=white)](https://hono.dev/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14%2B-4169E1?logo=postgresql&logoColor=white)](https://www.postgresql.org/)
[![Drizzle ORM](https://img.shields.io/badge/Drizzle_ORM-0.38.4-C5F74F?logo=drizzle&logoColor=black)](https://orm.drizzle.team/)
[![Vitest](https://img.shields.io/badge/Vitest-3.0.5-6E9F18?logo=vitest&logoColor=white)](https://vitest.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](#-license--acknowledgements)

---

## 📑 Table of Contents

- [Executive Summary](#-executive-summary)
- [Key Differentiators & Problem Statement](#-key-differentiators--problem-statement)
- [System Architecture](#-system-architecture)
  - [High-Level Architectural Workflow](#high-level-architectural-workflow)
  - [Core Layer Responsibilities](#core-layer-responsibilities)
- [Technology Stack](#-technology-stack)
- [Repository Structure](#-repository-structure)
- [Functional Modules & Features](#-functional-modules--features)
  - [1. Authentication, Multi-Tenancy & RBAC](#1-authentication-multi-tenancy--rbac)
  - [2. Academic & Curriculum Management](#2-academic--curriculum-management)
  - [3. Attendance Tracking & Hardware RFID Webhooks](#3-attendance-tracking--hardware-rfid-webhooks)
  - [4. Fee & Financial Operations (Razorpay Integration)](#4-fee--financial-operations-razorpay-integration)
  - [5. Campus Living: Hostel & Digital Library](#5-campus-living-hostel--digital-library)
  - [6. AI Campus Assistant (RAG & Knowledge Base)](#6-ai-campus-assistant-rag--knowledge-base)
  - [7. Executive Analytics & Dropout Risk Engine](#7-executive-analytics--dropout-risk-engine)
  - [8. Institutional White-Labelling & Site Configuration](#8-institutional-white-labelling--site-configuration)
  - [9. Responsive Public Landing Page](#9-responsive-public-landing-page)
  - [Feature Implementation Status](#feature-implementation-status)
- [Database Design & Schema](#-database-design--schema)
  - [Entity Relationship Diagram (ERD)](#entity-relationship-diagram-erd)
  - [Table Specifications](#table-specifications)
- [REST API Documentation](#-rest-api-documentation)
- [Prerequisites & Installation](#-prerequisites--installation)
  - [1. System Prerequisites](#1-system-prerequisites)
  - [2. Clone the Repository](#2-clone-the-repository)
  - [3. Backend Configuration](#3-backend-configuration)
  - [4. Frontend Configuration](#4-frontend-configuration)
  - [5. Database Initialization & Migrations](#5-database-initialization--migrations)
  - [6. Running Development Servers](#6-running-development-servers)
- [Environment Variables](#-environment-variables)
- [Database CLI Commands](#-database-cli-commands)
- [Testing & Quality Assurance](#-testing--quality-assurance)
- [User Roles & Onboarding Guide](#-user-roles--onboarding-guide)
- [Security & Data Integrity Practices](#-security--data-integrity-practices)
- [Screenshots & User Interface](#-screenshots--user-interface)
- [Troubleshooting & Common Issues](#-troubleshooting--common-issues)
- [Future Scope & Roadmap](#-future-scope--roadmap)
- [Academic Project Details](#-academic-project-details)
- [License & Acknowledgements](#-license--acknowledgements)

---

## 📌 Executive Summary

Modern higher-education campuses face significant operational friction from fragmented systems: separate tools for student records, manual paper-based attendance, offline fee reconciliation, isolated hostel allotment, and disjointed communication channels.

The **Smart Campus Management System** solves this challenge by delivering a **unified, multi-tenant academic and operational ERP**. It provides role-tailored dashboards for **Administrators**, **Heads of Department (HODs)**, **Teachers/Faculty**, **Students**, and **Staff**. The platform incorporates real-time IoT RFID turnstile webhook processing, cryptographic online fee payments via Razorpay, an AI campus helpdesk grounded in official institutional policies, predictive dropout-risk analytics, and zero-downtime white-label institutional customization.

---

## 💡 Key Differentiators & Problem Statement

| Challenge in Traditional Campuses | Smart Campus Management Solution |
| :--- | :--- |
| **Scattered Student Data & Portals** | Unified database storing student profiles, enrollments, grades, fees, hostel rooms, and library records in one place. |
| **Proxy & Inaccurate Attendance** | Dual-mode tracking: manual roll-call for faculty and real-time HTTP webhooks for hardware RFID turnstiles and biometric scanners. |
| **Manual Fee Tracking & Reconciliation** | In-app Razorpay payment workflow with automated HMAC SHA-256 signature verification and digital receipt generation. |
| **High Support Ticket Volume** | Retrieval-Augmented Generation (RAG) AI assistant grounded in institutional bylaws to provide instant answers without hallucination. |
| **Late Intervention for At-Risk Students** | Automated dropout-risk engine flagging students with attendance $<75\%$ or failing exam grades for early counselor intervention. |
| **Rigid Branding & Vendor Lock-In** | Dynamic `/admin` white-label engine allowing institutions to customize campus name, logo, theme colors, and active modules on the fly. |

---

## 🏗️ System Architecture

### High-Level Architectural Workflow

```mermaid
flowchart TB
    subgraph ClientLayer["Frontend Client (React 18 + Vite SPA)"]
        Landing["Landing Page (/landing)"]
        Login["Unified Portal Login (/login)"]
        Dashboard["Role-Based Dashboard\n(Admin | HOD | Faculty | Student | Staff)"]
        AdminWizard["Dev Admin / Branding Wizard (/admin)"]
        AiWidget["AI Chatbot Widget (Pinned)"]
    end

    subgraph GatewayLayer["Networking & Proxy"]
        ViteProxy["Vite Dev Server Proxy (Port 5173)\n/api -> http://localhost:3000"]
    end

    subgraph BackendLayer["Backend Server (Hono.js + TypeScript - Port 3000)"]
        App["Hono Core App (app.ts)"]
        CORS["CORS & Error Handlers"]
        AuthMiddleware["JWT Authentication & RBAC Guard"]

        subgraph ModuleControllers["Route & Service Modules"]
            AuthMod["Auth & Users Module"]
            AcadMod["Academics & Timetable"]
            AttMod["Attendance & RFID Webhook"]
            FeeMod["Fees & Razorpay Payment"]
            CampMod["Hostel & Digital Library"]
            AiMod["AI Assistant & RAG Engine"]
            AnalytMod["Analytics & Risk Engine"]
            SiteMod["Site Config & Branding"]
        end
    end

    subgraph DataLayer["Persistence Layer"]
        Drizzle["Drizzle ORM (Type-Safe Query Builder)"]
        Postgres[(PostgreSQL 14+\n15 Relational Tables + Custom Types)]
    end

    subgraph ExternalServices["External Systems & Hardware"]
        RFID["Campus Turnstiles / RFID Scanners\n(POST /api/attendance/webhook/rfid)"]
        Razorpay["Razorpay Payment Gateway\n(Order Creation & Signature Verification)"]
    end

    ClientLayer -->|HTTP Requests| ViteProxy
    ViteProxy -->|Reverse Proxy /api| App
    App --> CORS
    CORS --> AuthMiddleware
    AuthMiddleware --> ModuleControllers

    AuthMod --> Drizzle
    AcadMod --> Drizzle
    AttMod --> Drizzle
    FeeMod --> Drizzle
    CampMod --> Drizzle
    AiMod --> Drizzle
    AnalytMod --> Drizzle
    SiteMod --> Drizzle

    Drizzle --> Postgres

    RFID -->|Webhook Scan Data| AttMod
    FeeMod <-->|Cryptographic Verification| Razorpay
```

### Core Layer Responsibilities

1. **Frontend Presentation Layer (`smart-campus/frontend`)**:
   - Single Page Application (SPA) driven by React 18, React Router v7, and custom Glassmorphism Vanilla CSS.
   - Centralized Axios client (`src/api/client.ts`) with request interceptors to automatically attach Bearer JWT tokens and response interceptors to handle seamless token renewal upon `401 Unauthorized`.
   - Global application state split cleanly between `AuthContext` (session, user identity, roles) and `SiteConfigContext` (live institution identity, theme palette, active modules).

2. **Backend API Services Layer (`smart-campus/backend`)**:
   - High-throughput Node.js web server built with **Hono.js** (`src/app.ts`), offering sub-millisecond route dispatching and built-in type inference.
   - Comprehensive request validation via **Zod** (`src/lib/validators.ts`), enforcing strict constraints before handlers execute.
   - Stateful fallback architecture: every service includes high-fidelity in-memory mock datasets to maintain full functionality during testing or database maintenance.

3. **Persistence Layer**:
   - PostgreSQL 14+ database managed through **Drizzle ORM**.
   - Strict schema definitions with PostgreSQL enums (`user_role`, `attendance_status`, `fee_status`, `book_status`), relational foreign key cascades, and UUID primary keys.

---

## 🛠️ Technology Stack

### Frontend Stack

| Technology | Exact Version | Purpose in Project |
| :--- | :--- | :--- |
| **React** | `^18.3.1` | Component-based UI library powering interactive dashboards and portals |
| **TypeScript** | `^5.7.3` | Compile-time static type safety across components, props, and API interfaces |
| **Vite** | `^6.1.0` | Ultra-fast build tool, local dev server with HMR, and API reverse proxy |
| **React Router DOM** | `^7.18.2` | Client-side routing for public landing, auth portals, and admin panels |
| **Lucide React** | `^0.475.0` | Modern, consistent icon library across all application views |
| **Axios** | `^1.7.9` | Promise-based HTTP client with token injection and auto-refresh interceptors |
| **Vanilla CSS** | Standard CSS3 | Custom Glassmorphism design system utilizing dynamic CSS custom properties (`var(--primary-color)`) |

### Backend Stack

| Technology | Exact Version | Purpose in Project |
| :--- | :--- | :--- |
| **Hono.js** | `^4.7.2` | Ultra-fast TypeScript web application framework |
| **@hono/node-server** | `^1.13.8` | Production Node.js HTTP server adapter for Hono applications |
| **Drizzle ORM** | `^0.38.4` | Type-safe SQL query builder and schema management toolkit |
| **Drizzle Kit** | `^0.30.4` | Migration generation, schema push CLI, and Drizzle Studio GUI |
| **pg (node-postgres)** | `^8.13.1` | PostgreSQL database driver and connection pool manager |
| **Zod** | `^3.24.1` | Runtime schema validation for requests, query parameters, and webhooks |
| **jsonwebtoken** | `^9.0.2` | Signing, verification, and decoding of HMAC-SHA256 JWT tokens |
| **bcryptjs** | `^3.0.2` | Cryptographic password hashing (10 salt rounds) |
| **Vitest** | `^3.0.5` | Fast unit and integration test runner with TypeScript support |
| **tsx** | `^4.19.2` | Real-time TypeScript execution and file watching in development |
| **dotenv** | `^16.4.7` | Zero-dependency environment variable loader |
| **cross-env** | `^10.1.0` | Cross-platform environment variable runner for Windows and Linux |

---

## 📁 Repository Structure

```text
Smart Campus Management/
├── .agents/                               # AI agent skills & customizations
├── .git/                                  # Git version control metadata
├── .gitignore                             # Git ignore rules for node_modules, build & env
├── AGENTS.md                              # Repository operational guidelines & rules
├── README.md                              # Master project technical documentation
└── smart-campus/                          # Core application root directory
    ├── backend/                           # Backend REST API Service
    │   ├── dist/                          # Compiled JavaScript production build (tsc)
    │   ├── src/
    │   │   ├── index.ts                   # Node HTTP server entry point (port listener)
    │   │   ├── app.ts                     # Hono application, global CORS, & route mounts
    │   │   ├── controllers/               # HTTP request controllers (7 controller files)
    │   │   │   ├── academic.controller.ts
    │   │   │   ├── ai.controller.ts
    │   │   │   ├── analytics.controller.ts
    │   │   │   ├── attendance.controller.ts
    │   │   │   ├── auth.controller.ts
    │   │   │   ├── fees.controller.ts
    │   │   │   └── hostel_library.controller.ts
    │   │   ├── db/                        # Database connectivity & schema definitions
    │   │   │   ├── client.ts              # pg Pool & Drizzle client instance
    │   │   │   ├── schema.ts              # 15 table definitions, enums & pgvector type
    │   │   │   ├── generate.ts            # Drizzle migration generator script
    │   │   │   ├── run_migrations.ts      # Migration execution runner (db:migrate & db:push)
    │   │   │   ├── clear_data.ts          # Safe cascade TRUNCATE data reset script
    │   │   │   └── migrations/            # Auto-generated SQL migration files
    │   │   ├── lib/                       # Shared utility libraries & validators
    │   │   │   ├── jwt.ts                 # Access and refresh token generation & verification
    │   │   │   ├── password.ts            # bcrypt password hashing & comparison
    │   │   │   └── validators.ts          # Zod validation schemas for all incoming payloads
    │   │   ├── middleware/                # Application middleware
    │   │   │   ├── authMiddleware.ts      # JWT inspection & Role-Based Access Control
    │   │   │   └── errorHandler.ts        # Global error interceptor & JSON formatter
    │   │   ├── routes/                    # API route definitions (9 modules)
    │   │   │   ├── academic.route.ts
    │   │   │   ├── ai.route.ts
    │   │   │   ├── analytics.route.ts
    │   │   │   ├── attendance.route.ts
    │   │   │   ├── auth.route.ts
    │   │   │   ├── fees.route.ts
    │   │   │   ├── health.route.ts
    │   │   │   ├── hostel_library.route.ts
    │   │   │   └── siteConfig.route.ts
    │   │   └── services/                  # Business logic & database operations
    │   │       ├── academic.service.ts
    │   │       ├── ai.service.ts
    │   │       ├── analytics.service.ts
    │   │       ├── attendance.service.ts
    │   │       ├── auth.service.ts
    │   │       ├── fees.service.ts
    │   │       ├── hostel_library.service.ts
    │   │       └── siteConfig.service.ts
    │   ├── tests/                         # Vitest integration test suites
    │   │   ├── all_modules.test.ts        # End-to-end module flow tests (9 tests)
    │   │   ├── auth.test.ts               # Authentication & token test suite (6 tests)
    │   │   └── multi_tenancy.test.ts      # Multi-tenant isolation & IDOR tests (6 tests)
    │   ├── drizzle.config.ts              # Drizzle Kit CLI configuration
    │   ├── package.json                   # Backend dependencies & npm scripts
    │   ├── tsconfig.json                  # TypeScript compiler options
    │   ├── .env                           # Local environment variables (ignored)
    │   └── .env.example                   # Environment variable template
    │
    └── frontend/                          # Frontend React SPA
        ├── dist/                          # Production Vite build output (HTML, JS, CSS)
        ├── public/                        # Static assets (favicon.svg)
        ├── src/
        │   ├── index.css                  # Custom Design System (CSS variables & glassmorphism)
        │   ├── main.tsx                   # React root entry point
        │   ├── App.tsx                    # Top-level routing & layout wrappers
        │   ├── api/
        │   │   └── client.ts              # Axios instance with JWT auto-refresh interceptors
        │   ├── components/
        │   │   ├── Navbar.tsx             # Authenticated top navigation bar
        │   │   ├── AiChatWidget.tsx       # Floating AI chatbot popup widget
        │   │   ├── landing/               # Public landing page sections (10 components)
        │   │   │   ├── AcademicsSection.tsx
        │   │   │   ├── AiAssistantSection.tsx
        │   │   │   ├── AttendanceFlowSection.tsx
        │   │   │   ├── EcosystemSection.tsx
        │   │   │   ├── FacilitiesSection.tsx
        │   │   │   ├── FooterSection.tsx
        │   │   │   ├── HeroSection.tsx
        │   │   │   ├── InstitutionSection.tsx
        │   │   │   ├── ModulesBentoGrid.tsx
        │   │   │   └── NavbarSection.tsx
        │   │   └── ui/                    # Reusable visual effects
        │   │       ├── Reveal.tsx         # Scroll-in view animations
        │   │       └── TiltCard.tsx       # Interactive 3D tilt cards
        │   ├── context/
        │   │   ├── AuthContext.tsx        # User identity, login, register, logout state
        │   │   └── SiteConfigContext.tsx  # Dynamic institution branding & module toggles
        │   └── pages/
        │       ├── DashboardPage.tsx      # Comprehensive role-adaptive dashboard
        │       ├── DevAdminPage.tsx       # Institution branding & setup wizard
        │       ├── LandingPage.tsx        # Public institutional showcase page
        │       ├── LandingPage.css        # Landing-specific styling rules
        │       └── LoginPage.tsx          # Portal authentication & registration forms
        ├── index.html                     # HTML5 single-page application template
        ├── package.json                   # Frontend dependencies & scripts
        ├── tsconfig.json                  # Frontend TypeScript configuration
        └── vite.config.ts                 # Vite bundler options & backend proxy mapping
```

---

## 🧩 Functional Modules & Features

### 1. Authentication, Multi-Tenancy & RBAC

- **Multi-Tenant Foundation**: Each user, course, record, and configuration belongs to an `institution_id` linked to the `institutions` table.
- **Six Specialized User Roles**:
  - `admin`: Full system control, user approval, invoice creation, branding setup.
  - `hod`: Departmental head; manages department teachers, bulk-imports students, approves students.
  - `teacher` / `faculty`: Records daily attendance, creates courses, publishes grades, issues library books.
  - `student`: Views enrolled courses, timetables, attendance percentages, grades, fee invoices, pays fees via Razorpay, searches books, chats with AI.
  - `staff`: Campus operations, library book issuance, and hostel management.
- **Single Admin Rule**: The system strictly restricts registration to **exactly 1 Admin per institution**.
- **Self-Registration & Approval Workflow**:
  - When users register, Admins are auto-approved (`isApproved: true`).
  - Students, faculty, teachers, and staff are registered with `isApproved: false`.
  - Unapproved accounts are blocked from logging in with a clear alert: *"Account pending admin approval. Please contact your institution administrator."*
  - Admins and HODs review pending applicants in the **User Approvals** dashboard tab.
- **Bulk CSV Student Onboarding**: HODs and Admins can import student cohorts by uploading or pasting standard CSV data (`fullName,email,department,studentId`).
- **Dynamic Departments**: Fetches active departments from existing campus users while providing sensible defaults (`Computer Science`, `AI & DS`).

### 2. Academic & Curriculum Management

- **Course Registry**: Admins and Faculty create courses with course codes (e.g., `CS101`), course titles, descriptions, credit hours (1–10), and departmental assignments.
- **Timetable Scheduling**: Defines class slots with day of the week, start time, end time, assigned faculty member, and specific campus room/laboratory.
- **Enrollment Mapping**: Connects students to specific course sections.
- **Exams & Transcripts**: Faculty publish scores out of 100 with letter grades (`A+`, `A`, `B`, etc.) and remarks. Students view personalized transcripts in their portal.

### 3. Attendance Tracking & Hardware RFID Webhooks

- **Faculty Roll-Call Mode**: Faculty select course sections and submit daily attendance records (`present`, `absent`, `late`, `excused`).
- **IoT RFID Turnstile Webhook**:
  - Dedicated endpoint: `POST /api/attendance/webhook/rfid`.
  - Hardware scanners at campus turnstiles post payload: `{ studentCardId: "RFID-CARD-8842", sectionId: "<uuid>" }`.
  - The backend resolves the student from their student ID / card ID and logs attendance directly into the database.
- **Attendance Percentage Engine**: Calculates per-student attendance rates in real time. If attendance drops below **75%**, a warning badge is displayed in the student dashboard.

### 4. Fee & Financial Operations (Razorpay Integration)

- **Invoice Creation**: Admins generate student invoices specifying title, amount in INR, and payment due date.
- **Razorpay Order Generation**:
  - Endpoint `POST /api/fees/razorpay/create-order` creates an order with currency `INR`, converting amounts into paise.
  - Features built-in **Insecure Direct Object Reference (IDOR)** protection: students can only initiate orders for invoices issued to their own account.
- **Cryptographic Signature Verification**:
  - Validates `razorpay_signature` using HMAC-SHA256 (`razorpay_order_id + "|" + razorpay_payment_id`) against `RAZORPAY_KEY_SECRET`.
  - On verification success, invoice status flips from `pending` to `paid` and generates a verifiable receipt identifier (`RCPT-<timestamp>`).

### 5. Campus Living: Hostel & Digital Library

- **Hostel Allocation**:
  - Tracks hostel blocks (e.g., *Block B - Mens Hostel*, *Block A - Womens Hostel*), room numbers, total capacity, and active occupancy counts.
  - Admins assign rooms to students with automated occupancy tracking.
- **Digital Library Catalog**:
  - Searchable catalog of books with title, author, ISBN, total copies, and available copies.
  - Staff issue books with fixed due dates; students can inspect their currently borrowed titles and due dates.

### 6. AI Campus Assistant (RAG & Knowledge Base)

- **Retrieval-Augmented Generation (RAG)**:
  - Users query the AI assistant through the pinned floating widget (`AiChatWidget.tsx`) or API (`POST /api/ai/chat`).
  - Queries are searched against indexed campus policies and bylaws in the `ai_embeddings` table.
- **Anti-Hallucination Fallback**:
  - If no verified campus records match the student's question, the assistant explicitly declines to answer and redirects the student to the Dean's Office rather than hallucinating rules.
- **Document Indexing**: Admins can index new policy documents via `POST /api/ai/index`.

### 7. Executive Analytics & Dropout Risk Engine

- **Campus Attendance Analytics**: Departmental breakdown of attendance percentages, monthly attendance trajectory, and student counts.
- **Fee Revenue Telemetry**: Calculates total invoiced revenue, collected funds, outstanding balances, and collection rates.
- **Rule-Based Dropout Risk Signals**:
  - Flags students as **High Risk** if attendance drops below $65\%$ or if there are $>14$ consecutive days of unexcused leave.
  - Flags students as **Moderate Risk** for attendance between $65\%$ and $75\%$ or failed exams (score $<40\%$).
  - Delivers actionable recommendations (e.g., *Parent-Teacher conference*, *Remedial tutoring*).

### 8. Institutional White-Labelling & Site Configuration

- **Zero-Downtime Customization (`/admin`)**:
  - Configure institution name, tagline, logo image URL, and institute code.
  - Modify landing page hero headlines, hero subheadings, and badge copy.
  - Live color palette adjustment: updates primary and accent hex codes dynamically reflected through CSS variables across the frontend.
  - Toggle visibility of individual modules on the public landing page.
- **Master Passcode Protection**:
  - Guarded by a server-side verified master passcode (default: `12345`) or Admin JWT credentials.
  - The public `GET /api/site-config` endpoint sanitizes output to **never expose master passcodes in plaintext**.

### 9. Responsive Public Landing Page

- **Modern Visual Design**: Built using high-contrast typography, interactive bento grids, glassmorphism cards, and smooth scroll animations.
- **Components**:
  - *Hero Section*: Configurable badge, headline, dynamic CTA buttons, and feature tags.
  - *Modules Bento Grid*: Interactive module cards with live status badges.
  - *Academic Ecosystem*: Visual map of connected campus workflows.
  - *Campus Living Showcase*: Highlights hostel and library facilities.
  - *AI Interactive Demo*: Preview of the campus chatbot directly on the landing page.

---

### Feature Implementation Status

| Feature / Module | Status | Verification Detail |
| :--- | :---: | :--- |
| Multi-Role Authentication & JWT Auto-Refresh | **Implemented** | Verified in `auth.service.ts` & `client.ts` |
| Single Admin Rule per Institution | **Implemented** | Verified in `auth.service.ts` |
| User Self-Registration & Approval Workflow | **Implemented** | Verified in `auth.controller.ts` & `DashboardPage.tsx` |
| Bulk CSV Student Onboarding | **Implemented** | Verified in `auth.service.ts` & `all_modules.test.ts` |
| Course & Timetable Management | **Implemented** | Verified in `academic.service.ts` |
| Exam Grade Publishing & Transcripts | **Implemented** | Verified in `academic.service.ts` |
| Manual Faculty Roll-Call Attendance | **Implemented** | Verified in `attendance.service.ts` |
| Hardware RFID Turnstile Webhook | **Implemented** | Verified in `attendance.service.ts` & `all_modules.test.ts` |
| Invoicing & Student Fee Ledger | **Implemented** | Verified in `fees.service.ts` |
| Razorpay Order Flow & IDOR Protection | **Implemented** | Verified in `fees.service.ts` & `multi_tenancy.test.ts` |
| Razorpay HMAC Signature Verification | **Implemented** | Verified in `fees.service.ts` |
| Hostel Room Allocation & Occupancy | **Implemented** | Verified in `hostel_library.service.ts` |
| Digital Library Catalog & Book Issuing | **Implemented** | Verified in `hostel_library.service.ts` |
| AI Campus Assistant with Policy RAG | **Implemented** | Verified in `ai.service.ts` & `AiChatWidget.tsx` |
| Executive Analytics & Dropout Risk Engine | **Implemented** | Verified in `analytics.service.ts` |
| Dynamic White-Labelling & Site Config | **Implemented** | Verified in `siteConfig.service.ts` & `DevAdminPage.tsx` |
| Native Biometric USB Scanner SDK Driver | *Planned* | Simulated via HTTP webhook `/api/attendance/webhook/rfid` |
| Automated PDF Receipt Generation | *Planned* | Receipt generated as digital verification token |
| SMS / WhatsApp Alert Gateway | *Planned* | Alerts currently displayed in-app |

---

## 🗄️ Database Design & Schema

The database is built on **PostgreSQL** and managed with **Drizzle ORM** (`smart-campus/backend/src/db/schema.ts`). All primary keys use `defaultRandom()` UUIDs, and foreign key cascades maintain referential integrity.

### Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    INSTITUTIONS ||--o{ USERS : "belongs to"
    INSTITUTIONS ||--o{ COURSES : "operates"
    INSTITUTIONS ||--o{ SITE_CONFIG : "configures"

    USERS ||--o{ SECTIONS : "instructs (faculty)"
    USERS ||--o{ ENROLLMENTS : "enrolled as student"
    USERS ||--o{ EXAM_RESULTS : "evaluated in"
    USERS ||--o{ ATTENDANCE : "logged attendance"
    USERS ||--o{ FEES : "billed fees"
    USERS ||--o{ HOSTEL_ALLOCATIONS : "allocated room"
    USERS ||--o{ LIBRARY_ISSUES : "borrowed books"

    COURSES ||--o{ SECTIONS : "has sections"
    COURSES ||--o{ EXAM_RESULTS : "grades for"

    SECTIONS ||--o{ ENROLLMENTS : "contains"
    SECTIONS ||--o{ TIMETABLES : "scheduled at"
    SECTIONS ||--o{ ATTENDANCE : "recorded for"

    HOSTEL_ROOMS ||--o{ HOSTEL_ALLOCATIONS : "allocates"
    LIBRARY_BOOKS ||--o{ LIBRARY_ISSUES : "issued as"

    INSTITUTIONS {
        uuid id PK
        varchar code "unique institution code e.g. SVCET or DEFAULT"
        varchar name
        text tagline
        text logo_url
        varchar primary_color
        varchar accent_color
        varchar font_family
        varchar master_passcode
        boolean is_active
        timestamp created_at
    }

    USERS {
        uuid id PK
        uuid institution_id FK
        varchar email
        text password_hash
        varchar full_name
        user_role role "role enum: admin, hod, teacher, faculty, student, staff"
        varchar department
        varchar student_id
        varchar employee_id
        boolean is_approved
        timestamp created_at
    }

    COURSES {
        uuid id PK
        uuid institution_id FK
        varchar code "e.g. CS101"
        varchar title
        text description
        integer credits
        varchar department
        timestamp created_at
    }

    SECTIONS {
        uuid id PK
        uuid institution_id FK
        uuid course_id FK
        uuid faculty_id FK
        varchar semester
        integer academic_year
    }

    ENROLLMENTS {
        uuid id PK
        uuid institution_id FK
        uuid student_id FK
        uuid section_id FK
        timestamp enrolled_at
    }

    TIMETABLES {
        uuid id PK
        uuid institution_id FK
        uuid section_id FK
        varchar day_of_week
        varchar start_time
        varchar end_time
        varchar room_number
    }

    EXAM_RESULTS {
        uuid id PK
        uuid institution_id FK
        uuid student_id FK
        uuid course_id FK
        varchar exam_name
        decimal score
        varchar grade
        text remarks
    }

    ATTENDANCE {
        uuid id PK
        uuid institution_id FK
        uuid student_id FK
        uuid section_id FK
        date date
        attendance_status status "enum: present, absent, late, excused"
        uuid recorded_by FK
    }

    FEES {
        uuid id PK
        uuid institution_id FK
        uuid student_id FK
        varchar title
        decimal amount
        date due_date
        fee_status status "enum: pending, paid, overdue"
        varchar razorpay_order_id
        varchar razorpay_payment_id
        timestamp paid_at
    }

    HOSTEL_ROOMS {
        uuid id PK
        uuid institution_id FK
        varchar room_number
        varchar block
        integer capacity
        integer occupied_count
    }

    HOSTEL_ALLOCATIONS {
        uuid id PK
        uuid institution_id FK
        uuid student_id FK
        uuid room_id FK
        timestamp allocated_at
    }

    LIBRARY_BOOKS {
        uuid id PK
        uuid institution_id FK
        varchar title
        varchar author
        varchar isbn
        integer total_copies
        integer available_copies
    }

    LIBRARY_ISSUES {
        uuid id PK
        uuid institution_id FK
        uuid book_id FK
        uuid student_id FK
        timestamp issued_at
        date due_date
        timestamp returned_at
    }

    AI_EMBEDDINGS {
        uuid id PK
        uuid institution_id FK
        varchar source_module
        varchar source_id
        varchar title
        text content
        vector embedding
        timestamp created_at
    }

    SITE_CONFIG {
        text id PK
        uuid institution_id FK
        boolean is_configured
        varchar system_name
        text system_tagline
        text logo_url
        varchar primary_color
        varchar accent_color
        varchar font_family
        varchar master_passcode
        varchar institute_code
        text modules_json
        timestamp updated_at
    }
```

### Table Specifications

1. **`institutions`**: Multi-tenant entity table storing institution code, name, theme colors, and configuration status.
2. **`users`**: System user records with hashed passwords, roles, department, registration numbers, and approval status.
3. **`courses`**: Academic syllabus courses with codes, credits, and departmental mappings.
4. **`sections`**: Course section offerings linking courses to specific semesters and teaching faculty.
5. **`enrollments`**: Junction table mapping enrolled students to course sections.
6. **`timetables`**: Weekly lecture schedules specifying weekday, time window, and room numbers.
7. **`exam_results`**: Graded assessments with scores, percentage marks, letter grades, and faculty remarks.
8. **`attendance`**: Daily roll-call and RFID scan records with status (`present`, `absent`, `late`, `excused`).
9. **`fees`**: Financial ledger tracking tuition and dues, Razorpay order IDs, payment IDs, and timestamps.
10. **`hostel_rooms`**: Residential blocks, room numbers, capacities, and active occupancy counters.
11. **`hostel_allocations`**: Assigned rooms for residential students.
12. **`library_books`**: Catalog of physical books, ISBN identifiers, and available copy counters.
13. **`library_issues`**: Active book checkouts, due dates, and return timestamps.
14. **`ai_embeddings`**: Text chunks and vector representations for the campus AI knowledge base.
15. **`site_config`**: Public white-labeling parameters, hero copy, theme palettes, and enabled feature modules.

---

## 📡 REST API Documentation

The backend exposes a well-structured RESTful API under the `/api` prefix. The root paths `GET /` and `GET /api` provide interactive JSON catalogs of all routes.

### 1. Authentication & User Management (`/api/auth`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/departments` | Public | List all active campus departments | None |
| `POST` | `/api/auth/register` | Public | Register a new user | `{ email, password, fullName, role, department?, studentId?, employeeId?, instituteCode? }` |
| `POST` | `/api/auth/login` | Public | Authenticate and obtain JWT tokens | `{ email, password, instituteCode? }` |
| `POST` | `/api/auth/refresh` | Public | Renew expired access token | `{ refreshToken }` |
| `GET` | `/api/auth/me` | Authenticated | Fetch current user profile | Header: `Authorization: Bearer <token>` |
| `GET` | `/api/auth/pending-users` | `admin`, `hod` | List accounts awaiting approval | Header: `Authorization: Bearer <token>` |
| `POST` | `/api/auth/approve-user` | `admin`, `hod` | Approve or reject a user account | `{ userId, approved: boolean }` |
| `POST` | `/api/auth/create-user` | `admin`, `hod` | Directly create pre-approved user | `{ email, password, fullName, role, department }` |
| `POST` | `/api/auth/import-students` | `admin`, `hod` | Bulk import students via CSV data | `{ students: [{ fullName, email, department, studentId }] }` |

### 2. Academic Module (`/api/academic`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/academic/courses` | Authenticated | List all active courses | None |
| `POST` | `/api/academic/courses` | `admin`, `faculty` | Create a new curriculum course | `{ code, title, credits, department, description? }` |
| `GET` | `/api/academic/timetable` | Authenticated | Fetch weekly class schedule | None |
| `POST` | `/api/academic/results` | `admin`, `faculty` | Publish student examination result | `{ studentId, courseId, examName, score, grade, remarks? }` |
| `GET` | `/api/academic/results/me` | Authenticated | View authenticated student grades | None |

### 3. Attendance Module (`/api/attendance`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/attendance/record` | `admin`, `faculty` | Submit manual section roll-call | `{ sectionId, date, records: [{ studentId, status }] }` |
| `POST` | `/api/attendance/webhook/rfid` | Public / Hardware | Webhook for IoT turnstile scans | `{ studentCardId, sectionId, timestamp? }` |
| `GET` | `/api/attendance/me` | Authenticated | Fetch personal attendance logs | None |

### 4. Fee & Financial Operations (`/api/fees`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/fees/me` | Authenticated | Fetch student fee invoices | None |
| `POST` | `/api/fees/invoice` | `admin` | Generate student fee invoice | `{ studentId, title, amount, dueDate }` |
| `POST` | `/api/fees/razorpay/create-order` | Authenticated | Create Razorpay payment order | `{ feeId }` |
| `POST` | `/api/fees/razorpay/verify` | Authenticated | Verify HMAC signature & mark paid | `{ feeId, razorpayOrderId, razorpayPaymentId, razorpaySignature? }` |

### 5. Campus Living: Hostel & Library (`/api/campus`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/campus/hostel/rooms` | Authenticated | List hostel rooms & occupancy | None |
| `POST` | `/api/campus/hostel/allocate` | `admin` | Allocate hostel room to student | `{ studentId, roomId }` |
| `GET` | `/api/campus/library/books` | Authenticated | Search library book catalog | None |
| `GET` | `/api/campus/library/my-issues` | Authenticated | View student's borrowed books | None |
| `POST` | `/api/campus/library/issue` | `admin`, `faculty` | Issue library book to student | `{ bookId, studentId, dueDate }` |

### 6. AI Campus Assistant (`/api/ai`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/ai/chat` | Authenticated | Send prompt to AI campus assistant | `{ message: string, contextModule?: string }` |
| `POST` | `/api/ai/index` | `admin` | Index official document into RAG | `{ sourceModule, title, content, sourceId? }` |

### 7. Executive Analytics (`/api/analytics`)

| Method | Endpoint | Access Level | Description | Request Body / Params |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/analytics/attendance-trends` | `admin`, `faculty` | Departmental attendance trends | None |
| `GET` | `/api/analytics/fee-report` | `admin` | Invoiced vs collected revenue | None |
| `GET` | `/api/analytics/dropout-risk` | `admin`, `faculty` | Retention risk & flagged students | None |

### 8. Site Configuration & White-Labelling (`/api/site-config`)

| Method | Endpoint | Access Level | Description | Request Body / Headers |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/site-config` | Public | Fetch sanitized live configuration | None |
| `POST` | `/api/site-config/verify-passcode`| Public | Check master passcode validity | `{ passcode: string }` |
| `PUT` | `/api/site-config` | Admin / Passcode | Update institution branding & themes | Header: `x-master-passcode` or Admin JWT |
| `POST` | `/api/site-config/reset` | `admin` | Reset site config to defaults | Header: `Authorization: Bearer <token>` |

### 9. Health & System Diagnostics

| Method | Endpoint | Access Level | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Deep system diagnostic (uptime, memory, process stats, module health) |
| `GET` | `/api/health` | Public | Standard JSON ping confirming API operational status |

---

## 🚀 Prerequisites & Installation

### 1. System Prerequisites

Before starting, ensure your local development machine has:

- **Node.js**: `v18.0.0` or `v20.0.0+` (LTS recommended)
- **npm**: `v9.0.0+`
- **PostgreSQL**: `v14.0+` (running locally or a cloud database instance on Supabase/Neon/Render)
- **Git**: Installed and accessible in your shell

### 2. Clone the Repository

```bash
git clone https://github.com/Vaishnav0299/smart-campus-management.git
cd "smart-campus-management"
```

### 3. Backend Configuration

Navigate to the backend directory, install packages, and set up your `.env`:

```bash
cd smart-campus/backend
npm install
```

Create `.env` inside `smart-campus/backend/` (or copy `.env.example`):

```bash
cp .env.example .env
```

Edit `.env` with your preferred credentials:

```env
PORT=3000
DATABASE_URL=postgres://postgres:postgres@localhost:5432/smart_campus
JWT_SECRET=your_super_secret_jwt_random_key_min_32_chars
RAZORPAY_KEY_ID=rzp_test_SmartCampus2026
RAZORPAY_KEY_SECRET=your_razorpay_key_secret
OPENAI_API_KEY=your_openai_api_key
```

### 4. Frontend Configuration

Navigate to the frontend directory and install dependencies:

```bash
cd ../frontend
npm install
```

Create `.env` inside `smart-campus/frontend/` (optional; defaults to the Vite `/api` proxy):

```env
VITE_API_URL=http://localhost:3000/api
```

### 5. Database Initialization & Migrations

1. Open your PostgreSQL terminal (`psql`) or database GUI (pgAdmin / DBeaver) and create the database:

```sql
CREATE DATABASE smart_campus;
```

2. Run the Drizzle migration runner from `smart-campus/backend/`:

```bash
cd ../backend

# Generate migration files from schema if modifying definitions
npm run db:generate

# Execute migrations against PostgreSQL
npm run db:migrate
```

### 6. Running Development Servers

Open two terminal windows:

#### Terminal 1 — Backend API
```bash
cd smart-campus/backend
npm run dev
```
> The API server will start on **`http://localhost:3000`**. You can verify it by opening `http://localhost:3000/health` in your browser.

#### Terminal 2 — Frontend Application
```bash
cd smart-campus/frontend
npm run dev
```
> The Vite frontend will boot on **`http://localhost:5173`**. Open this URL in your web browser.

---

## 🔐 Environment Variables

### Backend (`smart-campus/backend/.env`)

| Variable | Type | Required | Default / Safe Example | Description |
| :--- | :---: | :---: | :--- | :--- |
| `PORT` | Number | No | `3000` | Port on which the Hono backend server listens |
| `DATABASE_URL` | String | **Yes** | `postgres://postgres:postgres@localhost:5432/smart_campus` | PostgreSQL connection string |
| `JWT_SECRET` | String | **Yes** | `change_this_to_a_long_random_secret` | Secret key used to sign and verify JWT tokens |
| `RAZORPAY_KEY_ID` | String | No | `rzp_test_SmartCampus2026` | Razorpay Merchant Key ID for online payments |
| `RAZORPAY_KEY_SECRET` | String | No | `your_razorpay_key_secret` | Razorpay secret key for HMAC SHA-256 signature verification |
| `OPENAI_API_KEY` | String | No | `your_openai_api_key` | Optional OpenAI key for external AI embeddings |

### Frontend (`smart-campus/frontend/.env`)

| Variable | Type | Required | Default / Safe Example | Description |
| :--- | :---: | :---: | :--- | :--- |
| `VITE_API_URL` | String | No | `http://localhost:3000/api` | Base URL for backend API requests |

> **Security Note**: Never commit actual secrets or production keys to version control. Both `.env` files are ignored by git in `.gitignore`.

---

## 🗄️ Database CLI Commands

All database management commands should be executed from `smart-campus/backend/`:

| Command | Script / Target | Description | Safe in Prod? |
| :--- | :--- | :--- | :---: |
| `npm run db:generate` | `tsx src/db/generate.ts` | Analyzes `schema.ts` and creates new migration `.sql` files in `migrations/` | Yes |
| `npm run db:migrate` | `tsx src/db/run_migrations.ts` | Applies all pending migrations to the PostgreSQL database | Yes |
| `npm run db:push` | `cross-env DB_MODE=push ...` | Synchronizes the schema with the database using the migration runner | Yes |
| `npm run db:studio` | `drizzle-kit studio` | Launches the interactive Drizzle Studio visual browser GUI | Yes |
| `npm run db:clear` | `tsx src/db/clear_data.ts` | **Destructive**: Truncates all 15 tables with `CASCADE` and resets identities | **No** (Dev Only) |

---

## 🧪 Testing & Quality Assurance

The project uses **Vitest** for integration and module testing. Tests are located in `smart-campus/backend/tests/`.

### Run Test Suite

```bash
cd smart-campus/backend
npm test
```

### Verified Test Suites

1. **`tests/auth.test.ts` (6 tests)**:
   - Validates user registration, password hashing, and single-admin enforcement.
   - Tests login token generation (`accessToken`, `refreshToken`).
   - Verifies token refresh and rejection of invalid signatures.
   - Checks `/health` system diagnostics.
2. **`tests/all_modules.test.ts` (9 tests)**:
   - End-to-end integration covering:
     - Auth token issuance and user profile retrieval.
     - Academic course creation and timetable querying.
     - Attendance percentage calculations and RFID webhook reception.
     - Fee invoice creation and Razorpay order payload structure.
     - AI assistant prompt-response grounding.
     - Hostel room inventory and library catalog search.
     - Admin approval of pending user accounts.
     - HOD faculty creation and CSV bulk student onboarding.
3. **`tests/multi_tenancy.test.ts` (6 tests)**:
   - Tenant isolation across institutions.
   - IDOR prevention ensuring students cannot initiate payment for other students' fees.
   - Security verification ensuring `/api/site-config` never leaks master passcodes.

> **Note on Test Isolation**: To run `multi_tenancy.test.ts` cleanly, ensure the database is fresh or run `npm run db:clear` first so that tenant setup does not encounter unique constraint conflicts from earlier test runs.

---

## 👥 User Roles & Onboarding Guide

### Initial Setup (First Launch)

1. Run migrations using `npm run db:migrate`.
2. Start the frontend and backend servers.
3. Visit `http://localhost:5173/admin` to open the **Dev Admin Setup Wizard**:
   - Enter the master passcode (default: `12345`).
   - Enter your institution's name (e.g., *Smart Campus Institute of Technology*), institute code, logo URL, and theme colors.
   - Save configuration.
4. Navigate to `http://localhost:5173/login` and **Register as Admin**:
   - The first admin registered for the institution is **auto-approved**.
   - Note: Only one admin account is allowed per institution.

### Onboarding Students & Faculty

1. Students and faculty self-register at `/login`.
2. Upon submitting the form, their accounts enter the `isApproved: false` state.
3. The Admin (or Department HOD) logs into the dashboard and opens the **User Approvals** tab.
4. Clicking **Approve** enables the user to log in immediately.
5. Alternatively, HODs can open the **Student Management** tab and bulk-import entire classes by pasting CSV data.

---

## 🔒 Security & Data Integrity Practices

- **Zero Plaintext Passwords**: All user credentials are encrypted with `bcryptjs` using 10 salt rounds prior to persistence.
- **Cryptographic Token Lifecycles**: Authentication uses short-lived JWT access tokens and persistent refresh tokens. Expired tokens are refreshed automatically by the frontend Axios interceptor.
- **Role-Based Authorization Guards**: Routes are protected with `authMiddleware(['admin', 'hod', ...])` to block unauthorized role elevation.
- **IDOR Protection**: Financial and academic operations cross-reference `studentId` and `institutionId` to ensure users cannot view or manipulate records belonging to others.
- **Razorpay HMAC SHA-256 Signatures**: Payment verifications confirm the authenticity of gateway callbacks before marking invoices as paid.
- **Sanitized Public Responses**: The public site configuration endpoint automatically strips out `masterPasscode` and private keys before sending data to clients.
- **Runtime Payload Validation**: Strict Zod validation on every input eliminates SQL injection vectors and malformed JSON payloads.

---

## 🖥️ Screenshots & User Interface

The application features a clean, responsive Glassmorphism design system built with custom CSS variables that adapt automatically to the institution's primary and accent colors.

### Key Screens

1. **Public Landing Page (`/landing`)**:
   - Interactive Hero section with institution badge and dynamic branding.
   - Modules Bento Grid displaying live statuses of campus services.
   - Interactive AI chatbot preview and campus ecosystem architecture.
2. **Authentication Portal (`/login`)**:
   - Toggle between Sign In and Self-Registration.
   - Department selector dynamically populated from the active campus directory.
   - Real-time approval status notice for newly registered accounts.
3. **Role-Adaptive Dashboard**:
   - *Overview Tab*: Quick-metric cards for attendance percentage, course count, pending dues, and active room assignment.
   - *Academics Tab*: Course catalog, weekly timetable schedule grid, and exam grade transcripts.
   - *Attendance Tab*: Visual percentage ring, breakdown of present/absent/late marks, and low-attendance risk alerts.
   - *Fees Tab*: Outstanding invoices, instant "Pay via Razorpay" modal, and digital receipts.
   - *Hostel & Library Tab*: Room block occupancy indicators and searchable library catalog.
   - *Analytics Tab*: Dropout-risk engine flagging at-risk students for academic counseling.
   - *User Approvals Tab (Admin / HOD)*: Real-time queue to approve or reject pending registrations.
   - *Student Management Tab (Admin / HOD)*: Direct account provisioning and CSV bulk import wizard.
4. **Dev Admin & White-Labelling Panel (`/admin`)**:
   - Master passcode authenticated branding panel to customize logos, theme colors, hero copy, and module visibility without redeploying.

> **Adding Screenshots**: To include visual previews in this documentation, save your screenshot images to a `docs/screenshots/` directory (e.g., `docs/screenshots/dashboard.png`) and reference them using standard Markdown: `![Dashboard Overview](docs/screenshots/dashboard.png)`.

---

## ❓ Troubleshooting & Common Issues

### 1. Database Connection Refused (`ECONNREFUSED 127.0.0.1:5432`)
- **Cause**: PostgreSQL service is not running or credentials in `DATABASE_URL` are incorrect.
- **Solution**: Check that the PostgreSQL service is active (`Get-Service postgresql*` on Windows or `sudo systemctl status postgresql` on Linux) and verify your username and password in `smart-campus/backend/.env`.

### 2. "Account pending admin approval" on Login
- **Cause**: Non-admin users require explicit approval by an Admin or HOD before their first sign-in.
- **Solution**: Log in with the institution's Admin account, navigate to the **User Approvals** tab in the dashboard, and approve the user.

### 3. "An Admin account already exists for this institution"
- **Cause**: The platform strictly enforces a single administrator account per institution.
- **Solution**: Log in with the existing admin account, or wipe the test database using `npm run db:clear` if resetting your local development environment.

### 4. Razorpay Signature Verification Failed
- **Cause**: `RAZORPAY_KEY_SECRET` in `.env` does not match the key used to generate the signature.
- **Solution**: Ensure consistent Razorpay test keys in `smart-campus/backend/.env`. For local testing without a live Razorpay merchant account, the system safely accepts test signature payloads.

### 5. Multi-Tenancy Tests Fail on Consecutive Runs
- **Cause**: Repeated test runs attempt to re-register fixed institution codes (`TENANT_A`).
- **Solution**: Clear the development database before running the full test suite:
  ```bash
  cd smart-campus/backend
  npm run db:clear
  npm test
  ```

---

## 🔮 Future Scope & Roadmap

- [ ] **Hardware Biometric SDK Driver**: Direct USB integration for ZKTeco and Mantra fingerprint scanners.
- [ ] **Automated PDF Transcripts & Receipts**: Server-side PDF generation for fee receipts and grade sheets using PDFKit.
- [ ] **Push & SMS Notifications**: Integration with Twilio and Firebase Cloud Messaging for urgent attendance shortage alerts.
- [ ] **External Vector DB Integration**: Production migration path from the custom Postgres vector column to managed Pinecone or pgvector extensions.
- [ ] **Parent Portal Role**: Read-only guardian accounts with real-time attendance and fee notifications.

---

## 🎓 Academic Project Details

- **Project Title**: Smart Campus Management System
- **Repository**: [https://github.com/Vaishnav0299/smart-campus-management](https://github.com/Vaishnav0299/smart-campus-management)
- **Primary Contributors**:
  - **Vaishnav Gaware** ([@Vaishnav0299](https://github.com/Vaishnav0299))
  - **Vedant Shete** ([@Shete923](https://github.com/Shete923))
- **Course / Degree**: *[To be completed by author: e.g., Bachelor of Technology in Computer Science]*
- **Department**: *[To be completed by author: e.g., Department of Computer Engineering / AI & DS]*
- **Institution**: *[To be completed by author: e.g., College / University Name]*
- **Project Guide / Supervisor**: *[To be completed by author: e.g., Prof. Guide Name]*
- **Academic Year**: *[To be completed by author: e.g., 2025–2026]*

---

## 📄 License & Acknowledgements

### License
This project is open-source and released under the **MIT License**. See the repository for full details.

### Acknowledgements & Dependencies
- [Hono.js](https://hono.dev/) — Ultrafast web framework for the backend.
- [React](https://react.dev/) & [Vite](https://vitejs.dev/) — Frontend build toolchain.
- [Drizzle ORM](https://orm.drizzle.team/) — Lightweight, type-safe SQL query builder.
- [Lucide Icons](https://lucide.dev/) — Consistent, beautiful icons.
- [Razorpay](https://razorpay.com/) — Secure payment infrastructure.
