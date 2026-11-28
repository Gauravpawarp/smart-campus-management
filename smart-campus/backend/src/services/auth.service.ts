import { randomBytes } from 'node:crypto';
import { and, eq, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { users, institutions, type User } from '../db/schema.js';
import { hashPassword, comparePassword } from '../lib/password.js';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  type TokenPayload,
} from '../lib/jwt.js';
import { type RegisterInput, type LoginInput, studentImportSchema } from '../lib/validators.js';
import { fail, required } from '../lib/errors.js';
import { lookupInstitution } from './siteConfig.service.js';

function publicUser({ passwordHash, ...user }: User) {
  return user;
}
function claims(user: User, code: string): TokenPayload {
  return {
    userId: user.id,
    institutionId: user.institutionId,
    instituteCode: code,
    email: user.email,
    role: user.role,
    department: user.department,
  };
}
async function campusFor(input: { instituteCode?: string; institutionId?: string }) {
  if (input.institutionId) {
    const [campus] = await db
      .select()
      .from(institutions)
      .where(and(eq(institutions.id, input.institutionId), eq(institutions.isActive, true)));
    if (!campus || (input.instituteCode && input.instituteCode !== campus.code))
      fail(404, 'Institution not found');
    return campus;
  }
  return required(await lookupInstitution(input.instituteCode || 'DEFAULT'), 'Institution not found');
}
function departmentFor(actor: TokenPayload, department?: string) {
  if (actor.role !== 'hod') return department;
  if (!actor.department || (department && actor.department !== department))
    fail(403, 'Choose a person in your department');
  return actor.department;
}
function directoryScope(actor: TokenPayload) {
  return and(
    eq(users.institutionId, actor.institutionId),
    actor.role === 'hod' ? eq(users.department, departmentFor(actor)!) : undefined,
  );
}

export class AuthService {
  static async register(input: RegisterInput) {
    if (input.role === 'admin') fail(403, 'Create the first administrator in institution setup');
    if (input.role === 'hod' && !input.department) fail(400, 'A department is required for an HOD');
    const campus = await campusFor(input);
    const [user] = await db
      .insert(users)
      .values({
        institutionId: campus.id,
        fullName: input.fullName,
        email: input.email,
        passwordHash: await hashPassword(input.password),
        role: input.role,
        department: input.department,
        employeeId: input.employeeId,
        studentId: input.studentId,
        isApproved: false,
      })
      .returning();
    return { user: publicUser(user), requiresApproval: true };
  }
  static async login(input: LoginInput) {
    const campus = await campusFor(input);
    const [user] = await db
      .select()
      .from(users)
      .where(and(eq(users.institutionId, campus.id), sql`lower(${users.email}) = ${input.email}`));
    if (!user || !(await comparePassword(input.password, user.passwordHash)))
      fail(401, 'Invalid email or password');
    if (!user.isApproved) fail(403, 'Registration is awaiting approval');
    const payload = claims(user, campus.code);
    return {
      user: { ...publicUser(user), instituteCode: campus.code },
      accessToken: generateAccessToken(payload),
      refreshToken: generateRefreshToken(payload),
    };
  }
  static async current(payload: TokenPayload) {
    const [record] = await db
      .select({ user: users, code: institutions.code })
      .from(users)
      .innerJoin(institutions, eq(users.institutionId, institutions.id))
      .where(
        and(
          eq(users.id, payload.userId),
          eq(users.institutionId, payload.institutionId),
          eq(users.isApproved, true),
          eq(institutions.isActive, true),
        ),
      );
    if (!record) fail(401, 'Account is unavailable or awaiting approval');
    return {
      user: { ...publicUser(record.user), instituteCode: record.code },
      claims: claims(record.user, record.code),
    };
  }
  static async refresh(token: string) {
    const payload = verifyRefreshToken(token);
    if (!payload) fail(401, 'Invalid or expired refresh token');
    return { accessToken: generateAccessToken((await this.current(payload)).claims) };
  }
  static pending(actor: TokenPayload) {
    return db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        department: users.department,
        role: users.role,
      })
      .from(users)
      .where(
        and(
          directoryScope(actor),
          eq(users.isApproved, false),
          actor.role === 'hod' ? inArray(users.role, ['teacher', 'faculty', 'student', 'staff']) : undefined,
        ),
      );
  }
  static async approve(userId: string, action: 'approve' | 'reject', actor: TokenPayload) {
    const scope = and(
      directoryScope(actor),
      eq(users.id, userId),
      eq(users.isApproved, false),
      actor.role === 'hod' ? inArray(users.role, ['teacher', 'faculty', 'student', 'staff']) : undefined,
    );
    const rows =
      action === 'approve'
        ? await db
            .update(users)
            .set({ isApproved: true, updatedAt: new Date() })
            .where(scope)
            .returning({ id: users.id })
        : await db.delete(users).where(scope).returning({ id: users.id });
    required(rows[0], 'Pending registration not found');
    return { success: true, userId, action };
  }
  static async create(input: RegisterInput, actor: TokenPayload) {
    if (input.role === 'admin' || (actor.role === 'hod' && input.role === 'hod'))
      fail(403, 'This role cannot be granted here');
    const department = departmentFor(actor, input.department);
    if (input.role === 'hod' && !department) fail(400, 'Choose a department for the HOD');
    const [row] = await db
      .insert(users)
      .values({
        institutionId: actor.institutionId,
        department,
        role: input.role,
        email: input.email,
        fullName: input.fullName,
        passwordHash: await hashPassword(input.password),
        employeeId: input.employeeId,
        studentId: input.studentId,
        rfidCardId: input.rfidCardId,
        isApproved: true,
      })
      .returning();
    return publicUser(row);
  }
  static async importStudents(students: z.infer<typeof studentImportSchema>[], actor: TokenPayload) {
    const values = [];
    const credentials: { email: string; password: string }[] = [];
    for (const student of students) {
      const password = student.password ?? randomBytes(14).toString('base64url');
      const department = departmentFor(actor, student.department);
      values.push({
        institutionId: actor.institutionId,
        email: student.email,
        fullName: student.fullName,
        department,
        studentId: student.studentId,
        rfidCardId: student.rfidCardId,
        passwordHash: await hashPassword(password),
        role: 'student' as const,
        isApproved: true,
      });
      if (!student.password) credentials.push({ email: student.email, password });
    }
    const rows = await db
      .insert(users)
      .values(values)
      .returning({ id: users.id, fullName: users.fullName, department: users.department, role: users.role });
    return { importedCount: rows.length, students: rows, credentials };
  }
  static directory(actor: TokenPayload) {
    return db
      .select({
        id: users.id,
        fullName: users.fullName,
        studentId: users.studentId,
        department: users.department,
        role: users.role,
      })
      .from(users)
      .where(
        and(
          directoryScope(actor),
          eq(users.isApproved, true),
          ['faculty', 'staff'].includes(actor.role) ? eq(users.role, 'student') : undefined,
        ),
      )
      .orderBy(users.fullName);
  }
  static async assignBadge(actor: TokenPayload, studentId: string, rfidCardId: string) {
    const [student] = await db
      .update(users)
      .set({ rfidCardId, updatedAt: new Date() })
      .where(
        and(
          directoryScope(actor),
          eq(users.id, studentId),
          eq(users.role, 'student'),
          eq(users.isApproved, true),
        ),
      )
      .returning({ id: users.id, fullName: users.fullName });
    return required(student, 'Approved student not found in your scope');
  }
  static async departments(code: string) {
    const campus = await lookupInstitution(code);
    if (!campus) return [];
    const rows = await db
      .selectDistinct({ name: users.department })
      .from(users)
      .where(and(eq(users.institutionId, campus.id), eq(users.isApproved, true)))
      .orderBy(users.department);
    return rows.flatMap((row) => (row.name ? [row.name] : []));
  }
}
