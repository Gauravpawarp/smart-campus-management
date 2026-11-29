import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  date,
  decimal,
  vector,
  pgEnum,
  uniqueIndex,
  jsonb,
  check,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import type { AcademicPolicy } from '../lib/policy.js';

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
export const users = pgTable(
  'users',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    email: varchar('email', { length: 255 }).notNull(),
    passwordHash: text('password_hash').notNull(),
    fullName: varchar('full_name', { length: 255 }).notNull(),
    role: roleEnum('role').default('student').notNull(),
    department: varchar('department', { length: 100 }),
    studentId: varchar('student_id', { length: 50 }), // Roll number / Student Reg No
    rfidCardId: varchar('rfid_card_id', { length: 80 }),
    employeeId: varchar('employee_id', { length: 50 }), // Staff / Faculty ID
    isApproved: boolean('is_approved').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('users_tenant_email').on(t.institutionId, sql`lower(${t.email})`),
    uniqueIndex('users_tenant_roll').on(t.institutionId, t.studentId),
    uniqueIndex('users_tenant_card').on(t.institutionId, t.rfidCardId),
    uniqueIndex('users_student_badge')
      .on(t.institutionId, sql`coalesce(${t.rfidCardId},${t.studentId})`)
      .where(sql`${t.role}='student'`),
    uniqueIndex('users_one_admin')
      .on(t.institutionId)
      .where(sql`${t.role} = 'admin'`),
  ],
);

// 2. Academic Module (Courses, Sections, Enrollments, Timetables, Exam Results)
export const courses = pgTable(
  'courses',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 20 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    description: text('description'),
    credits: integer('credits').default(3).notNull(),
    department: varchar('department', { length: 100 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('courses_tenant_code').on(t.institutionId, t.code)],
);

export const sections = pgTable('sections', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id')
    .notNull()
    .references(() => institutions.id, { onDelete: 'cascade' }),
  courseId: uuid('course_id')
    .references(() => courses.id, { onDelete: 'cascade' })
    .notNull(),
  facultyId: uuid('faculty_id')
    .references(() => users.id)
    .notNull(),
  semester: varchar('semester', { length: 20 }).notNull(), // e.g. "Fall 2026"
  academicYear: integer('academic_year').notNull(), // e.g. 2026
  startsOn: date('starts_on'),
  endsOn: date('ends_on'),
});

export const enrollments = pgTable(
  'enrollments',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    sectionId: uuid('section_id')
      .references(() => sections.id, { onDelete: 'cascade' })
      .notNull(),
    enrolledAt: timestamp('enrolled_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('enrollment_student_section').on(t.studentId, t.sectionId)],
);

export const timetables = pgTable('timetables', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id')
    .notNull()
    .references(() => institutions.id, { onDelete: 'cascade' }),
  sectionId: uuid('section_id')
    .references(() => sections.id, { onDelete: 'cascade' })
    .notNull(),
  dayOfWeek: varchar('day_of_week', { length: 15 }).notNull(), // e.g. "Monday", "Tuesday"
  startTime: varchar('start_time', { length: 10 }).notNull(), // e.g. "09:00"
  endTime: varchar('end_time', { length: 10 }).notNull(), // e.g. "10:30"
  roomNumber: varchar('room_number', { length: 50 }).notNull(),
});

export const examResults = pgTable(
  'exam_results',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    courseId: uuid('course_id')
      .references(() => courses.id, { onDelete: 'cascade' })
      .notNull(),
    examName: varchar('exam_name', { length: 100 }).notNull(), // e.g. "Midterm", "Final"
    sectionId: uuid('section_id').references(() => sections.id),
    score: decimal('score', { precision: 5, scale: 2 }).notNull(),
    grade: varchar('grade', { length: 5 }).notNull(),
    remarks: text('remarks'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('results_student_section_exam').on(t.studentId, t.sectionId, t.examName)],
);

// 3. Attendance Module
export const attendance = pgTable(
  'attendance',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    sectionId: uuid('section_id')
      .references(() => sections.id, { onDelete: 'cascade' })
      .notNull(),
    date: date('date').notNull(),
    status: attendanceStatusEnum('status').default('present').notNull(),
    recordedBy: uuid('recorded_by').references(() => users.id),
    timetableId: uuid('timetable_id').references(() => timetables.id),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('attendance_student_slot_date').on(t.studentId, t.timetableId, t.date)],
);

// 4. Fee & Finance Module
export const fees = pgTable(
  'fees',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    amount: decimal('amount', { precision: 10, scale: 2 }).notNull(),
    dueDate: date('due_date').notNull(),
    status: feeStatusEnum('status').default('pending').notNull(),
    razorpayOrderId: varchar('razorpay_order_id', { length: 255 }),
    razorpayPaymentId: varchar('razorpay_payment_id', { length: 255 }),
    paidAt: timestamp('paid_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    uniqueIndex('fees_provider_payment').on(t.razorpayPaymentId),
    uniqueIndex('fees_provider_order').on(t.razorpayOrderId),
  ],
);

// 5. Hostel & Library Module
export const hostelRooms = pgTable(
  'hostel_rooms',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    roomNumber: varchar('room_number', { length: 20 }).notNull(),
    block: varchar('block', { length: 50 }).notNull(),
    capacity: integer('capacity').default(2).notNull(),
    occupiedCount: integer('occupied_count').default(0).notNull(),
  },
  (t) => [
    check(
      'hostel_occupancy_valid',
      sql`${t.capacity} > 0 and ${t.occupiedCount} between 0 and ${t.capacity}`,
    ),
    uniqueIndex('hostel_tenant_room').on(t.institutionId, t.block, t.roomNumber),
  ],
);

export const hostelAllocations = pgTable(
  'hostel_allocations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    studentId: uuid('student_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    roomId: uuid('room_id')
      .references(() => hostelRooms.id)
      .notNull(),
    allocatedAt: timestamp('allocated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('hostel_one_room_per_student').on(t.studentId)],
);

export const libraryBooks = pgTable(
  'library_books',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 255 }).notNull(),
    author: varchar('author', { length: 255 }).notNull(),
    isbn: varchar('isbn', { length: 50 }),
    totalCopies: integer('total_copies').default(1).notNull(),
    availableCopies: integer('available_copies').default(1).notNull(),
  },
  (t) => [
    check(
      'library_stock_valid',
      sql`${t.totalCopies} >= 0 and ${t.availableCopies} between 0 and ${t.totalCopies}`,
    ),
  ],
);

export const libraryIssues = pgTable('library_issues', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id')
    .notNull()
    .references(() => institutions.id, { onDelete: 'cascade' }),
  bookId: uuid('book_id')
    .references(() => libraryBooks.id)
    .notNull(),
  studentId: uuid('student_id')
    .references(() => users.id)
    .notNull(),
  issuedAt: timestamp('issued_at').defaultNow().notNull(),
  dueDate: date('due_date').notNull(),
  returnedAt: timestamp('returned_at'),
});

// 6. AI Assistant Embedding Vector Storage (pgvector)
export const aiEmbeddings = pgTable('ai_embeddings', {
  id: uuid('id').defaultRandom().primaryKey(),
  institutionId: uuid('institution_id')
    .notNull()
    .references(() => institutions.id, { onDelete: 'cascade' }),
  sourceModule: varchar('source_module', { length: 50 }).notNull(), // "policy", "timetable", "fee", "course"
  sourceId: varchar('source_id', { length: 255 }),
  title: varchar('title', { length: 255 }).notNull(),
  content: text('content').notNull(),
  embedding: vector('embedding', { dimensions: 1536 }),
  chunkIndex: integer('chunk_index').default(0).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const aiDocuments = pgTable(
  'ai_documents',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    sourceModule: varchar('source_module', { length: 50 }).notNull(),
    title: varchar('title', { length: 255 }).notNull(),
    originalFileName: varchar('original_file_name', { length: 255 }).notNull(),
    storagePath: text('storage_path').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('ai_documents_storage_path').on(table.storagePath)],
);

// 7. Site Configuration Table (Pre-login branding, themes, hero text & landing modules)
export const siteConfigTable = pgTable(
  'site_config',
  {
    id: text('id').primaryKey(),
    institutionId: uuid('institution_id')
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    isConfigured: boolean('is_configured').default(false).notNull(),
    systemName: varchar('system_name', { length: 255 }).notNull().default(''),
    systemTagline: text('system_tagline').notNull().default(''),
    logoUrl: text('logo_url').notNull().default(''),
    heroBadgeText: text('hero_badge_text').notNull().default('INSTITUTIONAL SMART CAMPUS MANAGEMENT'),
    heroTitleMain: text('hero_title_main').notNull().default('Unified Academic & Operational Platform'),
    heroTitleHighlight: text('hero_title_highlight').notNull().default('For Modern Educational Institutions'),
    heroSubtitle: text('hero_subtitle')
      .notNull()
      .default(
        'A single connected platform designed to streamline student administration, faculty scheduling, real-time attendance tracking, fee management, and campus security.',
      ),
    primaryColor: varchar('primary_color', { length: 20 }).notNull().default('#2563eb'),
    accentColor: varchar('accent_color', { length: 20 }).notNull().default('#1d4ed8'),
    fontFamily: varchar('font_family', { length: 100 }).notNull().default('Inter'),
    masterPasscode: varchar('master_passcode', { length: 255 }).notNull().default(''),
    instituteCode: varchar('institute_code', { length: 50 }).notNull().default(''),
    modulesJson: text('modules_json').notNull(),
    academicPolicy: jsonb('academic_policy').$type<AcademicPolicy>(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [uniqueIndex('site_config_per_institution').on(t.institutionId)],
);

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
export type AiDocument = typeof aiDocuments.$inferSelect;
export type SiteConfigRecord = typeof siteConfigTable.$inferSelect;
