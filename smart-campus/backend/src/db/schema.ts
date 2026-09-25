import { pgTable, uuid, varchar, text, integer, boolean, timestamp, date, decimal, customType, pgEnum } from 'drizzle-orm/pg-core';

// Custom vector column type compatible with standard PostgreSQL and pgvector
export const vector = customType<{ data: number[] }>({
  dataType() {
    return 'text'; // Text representation for standard Postgres compatibility
  },
  toDriver(value: number[]) {
    return JSON.stringify(value);
  },
  fromDriver(value: unknown) {
    return typeof value === 'string' ? JSON.parse(value) : (value as number[]);
  },
});

// Enums
export const roleEnum = pgEnum('user_role', ['admin', 'hod', 'teacher', 'faculty', 'student', 'staff']);
export const attendanceStatusEnum = pgEnum('attendance_status', ['present', 'absent', 'late', 'excused']);
export const feeStatusEnum = pgEnum('fee_status', ['pending', 'paid', 'overdue']);
export const bookStatusEnum = pgEnum('book_status', ['available', 'issued', 'reserved']);

// 0. Multi-Tenant Institutions Table (Tenant Entity)
export const institutions = pgTable('institutions', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 50 }).notNull().unique(), // e.g., 'SVCET', 'IITB', 'DEFAULT'
  tagline: text('tagline').default(''),
  logoUrl: text('logo_url').default(''),
  primaryColor: varchar('primary_color', { length: 20 }).default('#2563eb'),
  accentColor: varchar('accent_color', { length: 20 }).default('#1d4ed8'),
  fontFamily: varchar('font_family', { length: 100 }).default('Inter'),
  masterPasscode: varchar('master_passcode', { length: 255 }).default(''),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 1. Roles & Users (Module 1: Auth & User Management)
export const users = pgTable('users', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  email: varchar('email', { length: 255 }).notNull(),
  passwordHash: text('password_hash').notNull(),
  fullName: varchar('full_name', { length: 255 }).notNull(),
  role: roleEnum('role').default('student').notNull(),
  department: varchar('department', { length: 100 }),
  studentId: varchar('student_id', { length: 50 }),   // Roll number / Student Reg No
  employeeId: varchar('employee_id', { length: 50 }), // Staff / Faculty ID
  isApproved: boolean('is_approved').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// 2. Academic Module (Courses, Sections, Enrollments, Timetables, Exam Results)
export const courses = pgTable('courses', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 20 }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  credits: integer('credits').default(3).notNull(),
  department: varchar('department', { length: 100 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const sections = pgTable('sections', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  courseId: uuid('course_id').references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  facultyId: uuid('faculty_id').references(() => users.id).notNull(),
  semester: varchar('semester', { length: 20 }).notNull(), // e.g. "Fall 2026"
  academicYear: integer('academic_year').notNull(),         // e.g. 2026
});

export const enrollments = pgTable('enrollments', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  sectionId: uuid('section_id').references(() => sections.id, { onDelete: 'cascade' }).notNull(),
  enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
});

export const timetables = pgTable('timetables', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  sectionId: uuid('section_id').references(() => sections.id, { onDelete: 'cascade' }).notNull(),
  dayOfWeek: varchar('day_of_week', { length: 15 }).notNull(), // e.g. "Monday", "Tuesday"
  startTime: varchar('start_time', { length: 10 }).notNull(), // e.g. "09:00"
  endTime: varchar('end_time', { length: 10 }).notNull(),     // e.g. "10:30"
  roomNumber: varchar('room_number', { length: 50 }).notNull(),
});

export const examResults = pgTable('exam_results', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  courseId: uuid('course_id').references(() => courses.id, { onDelete: 'cascade' }).notNull(),
  examName: varchar('exam_name', { length: 100 }).notNull(), // e.g. "Midterm", "Final"
  score: decimal('score', { precision: 5, scale: 2 }).notNull(),
  grade: varchar('grade', { length: 5 }).notNull(),
  remarks: text('remarks'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 3. Attendance Module
export const attendance = pgTable('attendance', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  sectionId: uuid('section_id').references(() => sections.id, { onDelete: 'cascade' }).notNull(),
  date: date('date').notNull(),
  status: attendanceStatusEnum('status').default('present').notNull(),
  recordedBy: uuid('recorded_by').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 4. Fee & Finance Module
export const fees = pgTable('fees', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  title: varchar('title', { length: 255 }).notNull(),
  amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
  dueDate: date('due_date').notNull(),
  status: feeStatusEnum('status').default('pending').notNull(),
  razorpayOrderId: varchar('razorpay_order_id', { length: 255 }),
  razorpayPaymentId: varchar('razorpay_payment_id', { length: 255 }),
  paidAt: timestamp('paid_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 5. Hostel & Library Module
export const hostelRooms = pgTable('hostel_rooms', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  roomNumber: varchar('room_number', { length: 20 }).notNull(),
  block: varchar('block', { length: 50 }).notNull(),
  capacity: integer('capacity').default(2).notNull(),
  occupiedCount: integer('occupied_count').default(0).notNull(),
});

export const hostelAllocations = pgTable('hostel_allocations', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  studentId: uuid('student_id').references(() => users.id, { onDelete: 'cascade' }).notNull(),
  roomId: uuid('room_id').references(() => hostelRooms.id).notNull(),
  allocatedAt: timestamp('allocated_at').defaultNow().notNull(),
});

export const libraryBooks = pgTable('library_books', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 255 }).notNull(),
  author: varchar('author', { length: 255 }).notNull(),
  isbn: varchar('isbn', { length: 50 }),
  totalCopies: integer('total_copies').default(1).notNull(),
  availableCopies: integer('available_copies').default(1).notNull(),
});

export const libraryIssues = pgTable('library_issues', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  bookId: uuid('book_id').references(() => libraryBooks.id).notNull(),
  studentId: uuid('student_id').references(() => users.id).notNull(),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  dueDate: date('due_date').notNull(),
  returnedAt: timestamp('returned_at'),
});

// 6. AI Assistant Embedding Vector Storage (pgvector)
export const aiEmbeddings = pgTable('ai_embeddings', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  sourceModule: varchar('source_module', { length: 50 }).notNull(), // "policy", "timetable", "fee", "course"
  sourceId: varchar('source_id', { length: 255 }),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').notNull(),
  embedding: vector('embedding'), // pgvector column
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// 7. Site Configuration Table (Pre-login branding, themes, hero text & landing modules)
export const siteConfigTable = pgTable('site_config', {
  id: text('id').primaryKey(),
  institutionId: uuid('institution_id').references(() => institutions.id, { onDelete: 'cascade' }),
  isConfigured: boolean('is_configured').default(false).notNull(),
  systemName: varchar('system_name', { length: 255 }).notNull().default(''),
  systemTagline: text('system_tagline').notNull().default(''),
  logoUrl: text('logo_url').notNull().default(''),
  heroBadgeText: text('hero_badge_text').notNull().default('INSTITUTIONAL SMART CAMPUS MANAGEMENT'),
  heroTitleMain: text('hero_title_main').notNull().default('Unified Academic & Operational Platform'),
  heroTitleHighlight: text('hero_title_highlight').notNull().default('For Modern Educational Institutions'),
  heroSubtitle: text('hero_subtitle').notNull().default('A single connected platform designed to streamline student administration, faculty scheduling, real-time attendance tracking, fee management, and campus security.'),
  primaryColor: varchar('primary_color', { length: 20 }).notNull().default('#2563eb'),
  accentColor: varchar('accent_color', { length: 20 }).notNull().default('#1d4ed8'),
  fontFamily: varchar('font_family', { length: 100 }).notNull().default('Inter'),
  masterPasscode: varchar('master_passcode', { length: 255 }).notNull().default(''),
  instituteCode: varchar('institute_code', { length: 50 }).notNull().default(''),
  modulesJson: text('modules_json').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// TypeScript type inferencing exports
export type Institution = typeof institutions.$inferSelect;
export type NewInstitution = typeof institutions.$inferInsert;
export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
export type Course = typeof courses.$inferSelect;
export type Section = typeof sections.$inferSelect;
export type Enrollment = typeof enrollments.$inferSelect;
export type Timetable = typeof timetables.$inferSelect;
export type ExamResult = typeof examResults.$inferSelect;
export type Attendance = typeof attendance.$inferSelect;
export type Fee = typeof fees.$inferSelect;
export type HostelRoom = typeof hostelRooms.$inferSelect;
export type HostelAllocation = typeof hostelAllocations.$inferSelect;
export type LibraryBook = typeof libraryBooks.$inferSelect;
export type LibraryIssue = typeof libraryIssues.$inferSelect;
export type AiEmbedding = typeof aiEmbeddings.$inferSelect;
export type SiteConfigRecord = typeof siteConfigTable.$inferSelect;
