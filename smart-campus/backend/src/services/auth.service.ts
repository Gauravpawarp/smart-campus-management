import { db } from '../db/client.js';
import { users, institutions, User, NewUser, Institution } from '../db/schema.js';
import { eq, and, sql } from 'drizzle-orm';
import { hashPassword, comparePassword } from '../lib/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, TokenPayload } from '../lib/jwt.js';
import { RegisterInput, LoginInput } from '../lib/validators.js';

// In-memory fallback store for offline/demo development when DB connection is not available
const inMemoryUsers: Map<string, User> = new Map();
const inMemoryInstitutions: Map<string, Institution> = new Map();

export class AuthService {
  private static readonly defaultDepartments = ['Computer Science', 'AI & DS'];

  private static normalizeDepartmentList(departments: Array<string | null | undefined>) {
    return Array.from(
      new Set(
        departments
          .map((department) => department?.trim())
          .filter((department): department is string => Boolean(department))
      )
    ).sort((left, right) => left.localeCompare(right));
  }

  /**
   * Helper to resolve or create an institution tenant record
   */
  static async resolveInstitution(instituteCode?: string, institutionId?: string): Promise<{ id: string; code: string; name: string }> {
    try {
      if (institutionId) {
        const res = await db.select().from(institutions).where(eq(institutions.id, institutionId)).limit(1);
        if (res.length > 0) return { id: res[0].id, code: res[0].code, name: res[0].name };
      }

      const code = (instituteCode || 'DEFAULT').toUpperCase();
      const existing = await db.select().from(institutions).where(eq(institutions.code, code)).limit(1);
      if (existing.length > 0) {
        return { id: existing[0].id, code: existing[0].code, name: existing[0].name };
      }

      // Create new institution tenant
      const inserted = await db.insert(institutions).values({
        code,
        name: code === 'DEFAULT' ? 'Smart Campus University' : `${code} Campus`,
        tagline: 'Unified Academic & Operational Platform',
        isActive: true,
      }).returning();

      return { id: inserted[0].id, code: inserted[0].code, name: inserted[0].name };
    } catch {
      // Memory fallback
      const code = (instituteCode || 'DEFAULT').toUpperCase();
      let inst = inMemoryInstitutions.get(code);
      if (!inst) {
        inst = {
          id: institutionId || `inst-${code.toLowerCase()}`,
          name: code === 'DEFAULT' ? 'Smart Campus University' : `${code} Campus`,
          code,
          tagline: 'Unified Academic & Operational Platform',
          logoUrl: '',
          primaryColor: '#2563eb',
          accentColor: '#1d4ed8',
          fontFamily: 'Inter',
          masterPasscode: '12345',
          isActive: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        inMemoryInstitutions.set(code, inst);
      }
      return { id: inst.id, code: inst.code, name: inst.name };
    }
  }

  static async getDepartments(institutionId?: string) {
    try {
      const query = institutionId
        ? db.select({ department: users.department }).from(users).where(eq(users.institutionId, institutionId))
        : db.select({ department: users.department }).from(users);

      const result = await query;
      return this.normalizeDepartmentList([
        ...this.defaultDepartments,
        ...result.map((row) => row.department),
      ]);
    } catch {
      return this.normalizeDepartmentList([
        ...this.defaultDepartments,
        ...Array.from(inMemoryUsers.values())
          .filter((u) => !institutionId || u.institutionId === institutionId)
          .map((user) => user.department),
      ]);
    }
  }

  /**
   * Register a new user scoped to an institution tenant
   */
  static async register(input: RegisterInput & { instituteCode?: string; institutionId?: string }) {
    const emailLower = input.email.toLowerCase();
    const inst = await this.resolveInstitution(input.instituteCode, input.institutionId);

    // Check if user exists in DB or memory fallback within this institution
    let existingUser: User | undefined;
    try {
      const result = await db
        .select()
        .from(users)
        .where(
          inst.id
            ? and(eq(users.email, emailLower), eq(users.institutionId, inst.id))
            : eq(users.email, emailLower)
        )
        .limit(1);
      existingUser = result[0];
    } catch {
      existingUser = Array.from(inMemoryUsers.values()).find(
        (u) => u.email === emailLower && (!inst.id || u.institutionId === inst.id)
      );
    }

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    // Enforce Single Admin Per Institution Rule
    if (input.role === 'admin') {
      let existingAdminCount = 0;
      try {
        const adminCheck = await db
          .select()
          .from(users)
          .where(
            inst.id
              ? and(eq(users.role, 'admin'), eq(users.institutionId, inst.id))
              : eq(users.role, 'admin')
          )
          .limit(1);
        existingAdminCount = adminCheck.length;
      } catch {
        existingAdminCount = Array.from(inMemoryUsers.values()).filter(
          (u) => u.role === 'admin' && (!inst.id || u.institutionId === inst.id)
        ).length;
      }
      if (existingAdminCount > 0) {
        throw new Error('An Admin account already exists for this institution. Only 1 Admin account is permitted per institution.');
      }
    }

    const passwordHash = await hashPassword(input.password);
    // Admins are auto-approved; students and faculty require admin approval
    const isApproved = input.role === 'admin';

    let newUser: User;

    try {
      const inserted = await db
        .insert(users)
        .values({
          institutionId: inst.id,
          email: emailLower,
          passwordHash,
          fullName: input.fullName,
          role: input.role || 'student',
          department: input.department || null,
          studentId: input.studentId || null,
          employeeId: input.employeeId || null,
          isApproved,
        })
        .returning();
      newUser = inserted[0];
    } catch {
      // Memory fallback if DB unavailable
      newUser = {
        id: crypto.randomUUID(),
        institutionId: inst.id,
        email: emailLower,
        passwordHash,
        fullName: input.fullName,
        role: input.role || 'student',
        department: input.department || null,
        studentId: input.studentId || null,
        employeeId: input.employeeId || null,
        isApproved,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemoryUsers.set(`${inst.id}:${emailLower}`, newUser);
    }

    const tokenPayload: TokenPayload = {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
      department: newUser.department,
      institutionId: newUser.institutionId || inst.id,
      instituteCode: inst.code,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const { passwordHash: _, ...userWithoutPassword } = newUser;

    return {
      user: { ...userWithoutPassword, instituteCode: inst.code },
      accessToken,
      refreshToken,
      requiresApproval: !newUser.isApproved,
    };
  }

  /**
   * Login user with credentials and institution context
   */
  static async login(input: LoginInput & { instituteCode?: string; institutionId?: string }) {
    const emailLower = input.email.toLowerCase();

    let user: User | undefined;
    try {
      if (input.institutionId) {
        const result = await db
          .select()
          .from(users)
          .where(and(eq(users.email, emailLower), eq(users.institutionId, input.institutionId)))
          .limit(1);
        user = result[0];
      } else if (input.instituteCode) {
        const inst = await this.resolveInstitution(input.instituteCode);
        const result = await db
          .select()
          .from(users)
          .where(and(eq(users.email, emailLower), eq(users.institutionId, inst.id)))
          .limit(1);
        user = result[0];
      } else {
        // Find user by email across institutions
        const result = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
        user = result[0];
      }
    } catch {
      user = Array.from(inMemoryUsers.values()).find((u) => u.email === emailLower);
    }

    if (!user) {
      user = Array.from(inMemoryUsers.values()).find((u) => u.email === emailLower);
    }

    if (!user) {
      throw new Error('Invalid email or password');
    }

    const isMatch = await comparePassword(input.password, user.passwordHash);
    if (!isMatch) {
      throw new Error('Invalid email or password');
    }

    // Guard: Account approval check
    if (user.isApproved === false) {
      throw new Error('Your registration request is pending Admin approval. Please contact administrator.');
    }

    const tokenPayload: TokenPayload = {
      userId: user.id,
      email: user.email,
      role: user.role,
      department: user.department,
      institutionId: user.institutionId,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const { passwordHash: _, ...userWithoutPassword } = user;

    return {
      user: userWithoutPassword,
      accessToken,
      refreshToken,
    };
  }

  /**
   * Fetch all users pending admin approval for the specific institution
   */
  static async getPendingUsers(institutionId?: string) {
    try {
      const query = institutionId
        ? db.select().from(users).where(and(eq(users.isApproved, false), eq(users.institutionId, institutionId)))
        : db.select().from(users).where(eq(users.isApproved, false));

      const dbPending = await query;
      const memPending = Array.from(inMemoryUsers.values()).filter(
        (u) => u.isApproved === false && (!institutionId || u.institutionId === institutionId)
      );
      const combined = [...dbPending, ...memPending];
      const uniqueMap = new Map();
      combined.forEach((u) => uniqueMap.set(u.id, u));
      return Array.from(uniqueMap.values()).map(({ passwordHash, ...rest }) => rest);
    } catch {
      return Array.from(inMemoryUsers.values())
        .filter((u) => u.isApproved === false && (!institutionId || u.institutionId === institutionId))
        .map(({ passwordHash, ...rest }) => rest);
    }
  }

  /**
   * Approve or reject pending user registration with tenant boundary verification
   */
  static async approveUser(
    userId: string,
    action: 'approve' | 'reject',
    approverPayload?: TokenPayload
  ) {
    try {
      if (action === 'approve') {
        if (approverPayload?.institutionId) {
          await db
            .update(users)
            .set({ isApproved: true, updatedAt: new Date() })
            .where(and(eq(users.id, userId), eq(users.institutionId, approverPayload.institutionId)));
        } else {
          await db.update(users).set({ isApproved: true, updatedAt: new Date() }).where(eq(users.id, userId));
        }
      } else {
        if (approverPayload?.institutionId) {
          await db
            .delete(users)
            .where(and(eq(users.id, userId), eq(users.institutionId, approverPayload.institutionId)));
        } else {
          await db.delete(users).where(eq(users.id, userId));
        }
      }
    } catch {
      // Memory fallback update
    }

    // Always sync memory map
    for (const [key, u] of inMemoryUsers.entries()) {
      if (u.id === userId) {
        if (action === 'approve') {
          u.isApproved = true;
          u.updatedAt = new Date();
        } else {
          inMemoryUsers.delete(key);
        }
      }
    }

    return { success: true, userId, action };
  }

  /**
   * Refresh JWT access token
   */
  static async refresh(refreshToken: string) {
    const payload = verifyRefreshToken(refreshToken);
    if (!payload) {
      throw new Error('Invalid or expired refresh token');
    }

    const newAccessToken = generateAccessToken({
      userId: payload.userId,
      email: payload.email,
      role: payload.role,
      department: payload.department,
      institutionId: payload.institutionId,
      instituteCode: payload.instituteCode,
    });

    return { accessToken: newAccessToken };
  }

  /**
   * Fetch current authenticated user by ID
   */
  static async getUserById(userId: string, institutionId?: string) {
    let user: User | undefined;
    try {
      const query = institutionId
        ? db.select().from(users).where(and(eq(users.id, userId), eq(users.institutionId, institutionId))).limit(1)
        : db.select().from(users).where(eq(users.id, userId)).limit(1);

      const result = await query;
      user = result[0];
    } catch {
      user = Array.from(inMemoryUsers.values()).find((u) => u.id === userId);
    }

    if (!user) {
      user = Array.from(inMemoryUsers.values()).find((u) => u.id === userId);
    }

    if (!user) {
      throw new Error('User not found');
    }

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Create a user (Teacher, Staff, Student) by Admin or HOD within the same institution
   */
  static async createUserByAdminOrHod(
    input: RegisterInput,
    creatorPayload: TokenPayload
  ) {
    const emailLower = input.email.toLowerCase();
    const targetInstitutionId = creatorPayload.institutionId || (await this.resolveInstitution()).id;

    // Enforce Single Admin Per Institution Rule
    if (input.role === 'admin') {
      let existingAdminCount = 0;
      try {
        const adminCheck = await db
          .select()
          .from(users)
          .where(and(eq(users.role, 'admin'), eq(users.institutionId, targetInstitutionId)))
          .limit(1);
        existingAdminCount = adminCheck.length;
      } catch {
        existingAdminCount = Array.from(inMemoryUsers.values()).filter(
          (u) => u.role === 'admin' && u.institutionId === targetInstitutionId
        ).length;
      }
      if (existingAdminCount > 0) {
        throw new Error('An Admin account already exists for this institution. Only 1 Admin account is permitted per institution.');
      }
    }

    // Auto-default department to HOD's department if created by an HOD
    let finalDepartment = input.department;
    if (creatorPayload.role === 'hod' || !finalDepartment) {
      finalDepartment = creatorPayload.department || input.department || 'Computer Science';
    }

    const passwordHash = await hashPassword(input.password);
    // Accounts created directly by Admin or HOD are auto-approved
    const isApproved = true;

    let newUser: User;
    try {
      const inserted = await db
        .insert(users)
        .values({
          institutionId: targetInstitutionId,
          email: emailLower,
          passwordHash,
          fullName: input.fullName,
          role: input.role || 'teacher',
          department: finalDepartment || null,
          studentId: input.studentId || null,
          employeeId: input.employeeId || `EMP-${Date.now().toString().slice(-4)}`,
          isApproved,
        })
        .returning();
      newUser = inserted[0];
    } catch {
      newUser = {
        id: crypto.randomUUID(),
        institutionId: targetInstitutionId,
        email: emailLower,
        passwordHash,
        fullName: input.fullName,
        role: input.role || 'teacher',
        department: finalDepartment || null,
        studentId: input.studentId || null,
        employeeId: input.employeeId || `EMP-${Date.now().toString().slice(-4)}`,
        isApproved,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      inMemoryUsers.set(`${targetInstitutionId}:${emailLower}`, newUser);
    }

    const { passwordHash: _, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  /**
   * Bulk import students via CSV/Excel parsed records by Admin or HOD within the same institution
   */
  static async importStudentsBulk(
    studentsList: Array<{ fullName: string; email: string; department?: string; studentId?: string; password?: string }>,
    creatorPayload: TokenPayload
  ) {
    const importedStudents: Array<any> = [];
    const targetInstitutionId = creatorPayload.institutionId || (await this.resolveInstitution()).id;

    for (const studentData of studentsList) {
      const emailLower = studentData.email.toLowerCase();
      let department = studentData.department;
      if (creatorPayload.role === 'hod' || !department) {
        department = creatorPayload.department || department || 'Computer Science';
      }

      const defaultPass = studentData.password || 'Student@123';
      const passwordHash = await hashPassword(defaultPass);
      const studentId = studentData.studentId || `STU-${Date.now().toString().slice(-4)}-${Math.floor(Math.random() * 1000)}`;

      let newUser: User;
      try {
        const inserted = await db
          .insert(users)
          .values({
            institutionId: targetInstitutionId,
            email: emailLower,
            passwordHash,
            fullName: studentData.fullName,
            role: 'student',
            department: department || null,
            studentId,
            employeeId: null,
            isApproved: true,
          })
          .returning();
        newUser = inserted[0];
      } catch {
        newUser = {
          id: crypto.randomUUID(),
          institutionId: targetInstitutionId,
          email: emailLower,
          passwordHash,
          fullName: studentData.fullName,
          role: 'student',
          department: department || null,
          studentId,
          employeeId: null,
          isApproved: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        inMemoryUsers.set(`${targetInstitutionId}:${emailLower}`, newUser);
      }

      const { passwordHash: _, ...u } = newUser;
      importedStudents.push(u);
    }

    return {
      importedCount: importedStudents.length,
      students: importedStudents,
    };
  }
}
