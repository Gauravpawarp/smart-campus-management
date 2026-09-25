import { z } from 'zod';

// --- Auth Schemas ---
export const registerSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  fullName: z.string().min(2, 'Full name must be at least 2 characters long'),
  role: z.enum(['admin', 'hod', 'teacher', 'faculty', 'student', 'staff']).default('student'),
  department: z.string().optional(),
  studentId: z.string().optional(),
  employeeId: z.string().optional(),
  instituteCode: z.string().optional(),
  institutionId: z.string().uuid().optional(),
});

export const bulkImportStudentsSchema = z.object({
  students: z.array(
    z.object({
      fullName: z.string().min(2),
      email: z.string().email(),
      department: z.string().optional(),
      studentId: z.string().optional(),
      password: z.string().optional(),
    })
  ).min(1, 'At least one student record is required for bulk import'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
  instituteCode: z.string().optional(),
  institutionId: z.string().uuid().optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// --- Academic Module Schemas ---
export const createCourseSchema = z.object({
  code: z.string().min(2, 'Course code is required (e.g. CS101)'),
  title: z.string().min(3, 'Course title is required'),
  description: z.string().optional(),
  credits: z.number().int().min(1).max(10).default(3),
  department: z.string().min(2, 'Department is required'),
});

export const createSectionSchema = z.object({
  courseId: z.string().uuid(),
  facultyId: z.string().uuid(),
  semester: z.string().min(2),
  academicYear: z.number().int().min(2020),
});

export const enrollSchema = z.object({
  sectionId: z.string().uuid(),
});

export const timetableSchema = z.object({
  sectionId: z.string().uuid(),
  dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
  startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Format HH:MM'),
  endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Format HH:MM'),
  roomNumber: z.string().min(1),
});

export const publishResultSchema = z.object({
  studentId: z.string().uuid(),
  courseId: z.string().uuid(),
  examName: z.string().min(2),
  score: z.number().min(0).max(100),
  grade: z.string().min(1).max(5),
  remarks: z.string().optional(),
});

// --- Attendance Module Schemas ---
export const recordAttendanceSchema = z.object({
  sectionId: z.string().uuid(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format YYYY-MM-DD'),
  records: z.array(
    z.object({
      studentId: z.string().uuid(),
      status: z.enum(['present', 'absent', 'late', 'excused']),
    })
  ),
});

export const rfidWebhookSchema = z.object({
  studentCardId: z.string().min(1),
  sectionId: z.string().uuid(),
  timestamp: z.string().optional(),
});

// --- Fee & Finance Schemas ---
export const createFeeInvoiceSchema = z.object({
  studentId: z.string().uuid(),
  title: z.string().min(3),
  amount: z.number().positive(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export const razorpayVerifySchema = z.object({
  feeId: z.string().uuid(),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().optional(),
});

// --- AI Assistant Schemas ---
export const aiChatSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty'),
  contextModule: z.enum(['all', 'timetable', 'fees', 'policies', 'courses']).default('all'),
});

export const indexDocumentSchema = z.object({
  sourceModule: z.string().min(1),
  sourceId: z.string().optional(),
  title: z.string().min(1),
  content: z.string().min(5),
});

// --- Hostel & Library Schemas ---
export const allocateHostelRoomSchema = z.object({
  studentId: z.string().uuid(),
  roomId: z.string().uuid(),
});

export const issueLibraryBookSchema = z.object({
  bookId: z.string().uuid(),
  studentId: z.string().uuid(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
