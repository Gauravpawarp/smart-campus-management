CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

DO $$ BEGIN
  CREATE TYPE "user_role" AS ENUM ('admin', 'faculty', 'student');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "attendance_status" AS ENUM ('present', 'absent', 'late', 'excused');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "fee_status" AS ENUM ('pending', 'paid', 'overdue');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
  CREATE TYPE "book_status" AS ENUM ('available', 'issued', 'reserved');
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "users" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "email" varchar(255) NOT NULL UNIQUE,
  "password_hash" text NOT NULL,
  "full_name" varchar(255) NOT NULL,
  "role" "user_role" NOT NULL DEFAULT 'student',
  "department" varchar(100),
  "student_id" varchar(50),
  "employee_id" varchar(50),
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "courses" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" varchar(20) NOT NULL UNIQUE,
  "title" varchar(255) NOT NULL,
  "description" text,
  "credits" integer NOT NULL DEFAULT 3,
  "department" varchar(100) NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "sections" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "course_id" uuid NOT NULL REFERENCES "courses"("id") ON DELETE cascade,
  "faculty_id" uuid NOT NULL REFERENCES "users"("id"),
  "semester" varchar(20) NOT NULL,
  "academic_year" integer NOT NULL
);

CREATE TABLE IF NOT EXISTS "enrollments" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "student_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "section_id" uuid NOT NULL REFERENCES "sections"("id") ON DELETE cascade,
  "enrolled_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "timetables" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "section_id" uuid NOT NULL REFERENCES "sections"("id") ON DELETE cascade,
  "day_of_week" varchar(15) NOT NULL,
  "start_time" varchar(10) NOT NULL,
  "end_time" varchar(10) NOT NULL,
  "room_number" varchar(50) NOT NULL
);

CREATE TABLE IF NOT EXISTS "exam_results" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "student_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "course_id" uuid NOT NULL REFERENCES "courses"("id") ON DELETE cascade,
  "exam_name" varchar(100) NOT NULL,
  "score" decimal(5, 2) NOT NULL,
  "grade" varchar(5) NOT NULL,
  "remarks" text,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "attendance" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "student_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "section_id" uuid NOT NULL REFERENCES "sections"("id") ON DELETE cascade,
  "date" date NOT NULL,
  "status" "attendance_status" NOT NULL DEFAULT 'present',
  "recorded_by" uuid REFERENCES "users"("id"),
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "fees" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "student_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "title" varchar(255) NOT NULL,
  "amount" decimal(10, 2) NOT NULL,
  "due_date" date NOT NULL,
  "status" "fee_status" NOT NULL DEFAULT 'pending',
  "razorpay_order_id" varchar(255),
  "razorpay_payment_id" varchar(255),
  "paid_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "hostel_rooms" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "room_number" varchar(20) NOT NULL,
  "block" varchar(50) NOT NULL,
  "capacity" integer NOT NULL DEFAULT 2,
  "occupied_count" integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS "hostel_allocations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "student_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE cascade,
  "room_id" uuid NOT NULL REFERENCES "hostel_rooms"("id"),
  "allocated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "library_books" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "title" varchar(255) NOT NULL,
  "author" varchar(255) NOT NULL,
  "isbn" varchar(50),
  "total_copies" integer NOT NULL DEFAULT 1,
  "available_copies" integer NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS "library_issues" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "book_id" uuid NOT NULL REFERENCES "library_books"("id"),
  "student_id" uuid NOT NULL REFERENCES "users"("id"),
  "issued_at" timestamp DEFAULT now() NOT NULL,
  "due_date" date NOT NULL,
  "returned_at" timestamp
);

CREATE TABLE IF NOT EXISTS "ai_embeddings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "source_module" varchar(50) NOT NULL,
  "source_id" varchar(255),
  "title" varchar(255) NOT NULL,
  "content" text NOT NULL,
  "embedding" vector(1536),
  "created_at" timestamp DEFAULT now() NOT NULL
);