import { z } from 'zod';
import { policySchema } from './policy.js';

export const id = z.string().uuid();
const name = (max: number) => z.string().trim().min(1).max(max);
export const instituteCode = z
  .string()
  .trim()
  .min(1)
  .max(50)
  .regex(/^[a-z\d_-]+$/i)
  .transform((v) => v.toUpperCase());
export const email = z
  .string()
  .trim()
  .email()
  .max(255)
  .transform((v) => v.toLowerCase());
export const password = z
  .string()
  .min(8)
  .refine((v) => Buffer.byteLength(v) <= 72, 'Passwords may contain up to 72 bytes');
export const role = z.enum(['admin', 'hod', 'teacher', 'faculty', 'student', 'staff']);
export const registerSchema = z.object({
  email,
  password,
  fullName: name(255),
  role: role.default('student'),
  department: name(100).optional(),
  studentId: name(50).optional(),
  rfidCardId: name(80).optional(),
  employeeId: name(50).optional(),
  instituteCode: instituteCode.optional(),
  institutionId: id.optional(),
});
export const studentImportSchema = registerSchema
  .pick({ email: true, fullName: true, department: true, studentId: true, rfidCardId: true })
  .extend({ password: password.optional() });
export const bulkImportStudentsSchema = z.object({ students: z.array(studentImportSchema).min(1).max(500) });
export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(256),
  instituteCode: instituteCode.optional(),
  institutionId: id.optional(),
});
export const refreshTokenSchema = z.object({ refreshToken: name(4096) });
export const approvalSchema = z.object({ userId: id, action: z.enum(['approve', 'reject']) });
export const createCourseSchema = z.object({
  code: name(20),
  title: name(255),
  description: z.string().max(4000).optional(),
  credits: z.number().int().min(1).max(10).default(3),
  department: name(100),
});
export const createSectionSchema = z
  .object({
    courseId: id,
    facultyId: id,
    semester: name(20),
    academicYear: z.number().int().min(2000).max(2200),
    startsOn: z.string().date().optional(),
    endsOn: z.string().date().optional(),
  })
  .refine(
    (s) => (!s.startsOn && !s.endsOn) || (s.startsOn && s.endsOn && s.startsOn <= s.endsOn),
    'Supply both term dates in chronological order',
  );
export const enrollSchema = z.object({ sectionId: id, studentId: id });
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
export const timetableSchema = z
  .object({
    sectionId: id,
    dayOfWeek: z.enum(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']),
    startTime: time,
    endTime: time,
    roomNumber: name(50),
  })
  .refine((v) => v.endTime > v.startTime, 'End time must follow start time');
export const publishResultSchema = z
  .object({
    sectionId: id.optional(),
    courseId: id.optional(),
    studentId: id,
    examName: name(100),
    score: z.number().min(0).max(100).multipleOf(0.01),
    remarks: z.string().max(2000).optional(),
  })
  .refine((r) => r.sectionId || r.courseId, 'Select a section');
export const isoDate = z.string().date();
export const attendanceStatus = z.enum(['present', 'absent', 'late', 'excused']);
export const recordAttendanceSchema = z.object({
  sectionId: id,
  timetableId: id.optional(),
  date: isoDate,
  records: z
    .array(z.object({ studentId: id, status: attendanceStatus }))
    .min(1)
    .max(500)
    .refine(
      (rows) => new Set(rows.map((r) => r.studentId)).size === rows.length,
      'A student appears more than once',
    ),
});
export const rfidWebhookSchema = z.object({
  studentCardId: name(80),
  sectionId: id.optional(),
  timestamp: z.string().datetime({ offset: true }),
});
export const createFeeInvoiceSchema = z.object({
  studentId: id,
  title: name(255),
  amount: z.number().positive().max(99999999.99).multipleOf(0.01),
  dueDate: isoDate,
});
export const razorpayVerifySchema = z.object({
  feeId: id,
  razorpayOrderId: name(255),
  razorpayPaymentId: name(255),
  razorpaySignature: z.string().regex(/^[0-9a-f]{64}$/i, 'A valid payment signature is required'),
});
export const aiChatSchema = z.object({ message: name(2000), contextModule: name(50).default('all') });
export const indexDocumentSchema = z.object({
  sourceModule: name(50),
  sourceId: name(255).optional(),
  title: name(255),
  content: name(120000),
});
export const pdfDocumentSchema = z.object({
  sourceModule: name(50),
  title: name(255),
});
export const allocateHostelRoomSchema = z.object({ studentId: id, roomId: id });
export const roomSchema = z.object({
  roomNumber: name(20),
  block: name(50),
  capacity: z.number().int().positive().max(1000),
});
export const bookSchema = z.object({
  title: name(255),
  author: name(255),
  isbn: name(50).optional(),
  totalCopies: z.number().int().positive().max(10000),
});
export const issueLibraryBookSchema = z.object({ bookId: id, studentId: id, dueDate: isoDate });
export const moduleSchema = z.object({
  id: name(80),
  title: name(120),
  desc: z.string().max(1500),
  tag: z.string().max(100),
  enabled: z.boolean().default(true),
});
const colour = z.string().regex(/^#[0-9a-f]{6}$/i);
export const brandingSchema = z
  .object({
    systemName: name(255),
    systemTagline: z.string().max(1000),
    logoUrl: z
      .string()
      .max(1000000)
      .refine(
        (v) => !v || /^https?:\/\//i.test(v) || /^data:image\/(png|jpeg|webp);base64,/i.test(v),
        'Use an image URL or a PNG, JPEG or WebP image',
      ),
    heroBadgeText: z.string().max(200),
    heroTitleMain: z.string().max(250),
    heroTitleHighlight: z.string().max(250),
    heroSubtitle: z.string().max(2000),
    primaryColor: colour,
    accentColor: colour,
    fontFamily: name(100),
    modules: z
      .array(moduleSchema)
      .max(40)
      .refine((ms) => new Set(ms.map((m) => m.id)).size === ms.length, 'Module IDs must be unique'),
    academicPolicy: policySchema,
  })
  .partial();
export const setupSchema = brandingSchema.extend({
  instituteCode,
  systemName: name(255),
  masterPasscode: password,
  setupKey: name(512).optional(),
  admin: z.object({ email, password, fullName: name(255) }),
});
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
