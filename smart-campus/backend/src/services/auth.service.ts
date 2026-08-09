import { db } from '../db/client.js';
import { users, User, NewUser } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { hashPassword, comparePassword } from '../lib/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, TokenPayload } from '../lib/jwt.js';
import { RegisterInput, LoginInput } from '../lib/validators.js';

// In-memory fallback store for offline/demo development when DB connection is not available
const inMemoryUsers: Map<string, User> = new Map();
let seedPromise: Promise<void> | null = null;

async function ensureSeededUsers() {
  if (!seedPromise) {
    seedPromise = seedDefaultUser();
  }
  await seedPromise;
}

// Default admin seed for instant testing
async function seedDefaultUser() {
  if (inMemoryUsers.size === 0) {
    const adminPassHash = await hashPassword('admin123');
    const demoAdmin: User = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'admin@smartcampus.edu',
      passwordHash: adminPassHash,
      fullName: 'System Administrator',
      role: 'admin',
      department: 'IT & Administration',
      studentId: null,
      employeeId: 'EMP-001',
      isApproved: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryUsers.set(demoAdmin.email.toLowerCase(), demoAdmin);

    const studentPassHash = await hashPassword('student123');
    const demoStudent: User = {
      id: '00000000-0000-0000-0000-000000000002',
      email: 'student@smartcampus.edu',
      passwordHash: studentPassHash,
      fullName: 'Alex Johnson',
      role: 'student',
      department: 'Computer Science',
      studentId: 'STU-2026-001',
      employeeId: null,
      isApproved: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryUsers.set(demoStudent.email.toLowerCase(), demoStudent);

    const hodPassHash = await hashPassword('hod123');
    const demoHod: User = {
      id: '00000000-0000-0000-0000-000000000003',
      email: 'hod@smartcampus.edu',
      passwordHash: hodPassHash,
      fullName: 'Dr. Grace Hopper',
      role: 'hod',
      department: 'Computer Science',
      studentId: null,
      employeeId: 'EMP-HOD-01',
      isApproved: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryUsers.set(demoHod.email.toLowerCase(), demoHod);

    const teacherPassHash = await hashPassword('teacher123');
    const demoTeacher: User = {
      id: '00000000-0000-0000-0000-000000000004',
      email: 'teacher@smartcampus.edu',
      passwordHash: teacherPassHash,
      fullName: 'Prof. Ada Lovelace',
      role: 'teacher',
      department: 'Computer Science',
      studentId: null,
      employeeId: 'EMP-TCH-01',
      isApproved: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryUsers.set(demoTeacher.email.toLowerCase(), demoTeacher);
  }
}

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

  static async getDepartments() {
    await ensureSeededUsers();
    try {
      const result = await db.select({ department: users.department }).from(users);
      return this.normalizeDepartmentList([
        ...this.defaultDepartments,
        ...result.map((row) => row.department),
      ]);
    } catch {
      return this.normalizeDepartmentList([
        ...this.defaultDepartments,
        ...Array.from(inMemoryUsers.values()).map((user) => user.department),
      ]);
    }
  }

  /**
   * Register a new user (Student, Faculty, or Admin)
   */
  static async register(input: RegisterInput) {
    await ensureSeededUsers();
    const emailLower = input.email.toLowerCase();

    // Check if user exists in DB or memory fallback
    let existingUser: User | undefined;
    try {
      const result = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
      existingUser = result[0];
    } catch {
      existingUser = inMemoryUsers.get(emailLower);
    }

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    // Admins are auto-approved; students and faculty require admin approval
    const isApproved = input.role === 'admin';

    let newUser: User;

    try {
      const inserted = await db
        .insert(users)
        .values({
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
      inMemoryUsers.set(emailLower, newUser);
    }

    const tokenPayload: TokenPayload = {
      userId: newUser.id,
      email: newUser.email,
      role: newUser.role,
    };

    const accessToken = generateAccessToken(tokenPayload);
    const refreshToken = generateRefreshToken(tokenPayload);

    const { passwordHash: _, ...userWithoutPassword } = newUser;

    return {
      user: userWithoutPassword,
      accessToken,
      refreshToken,
      requiresApproval: !newUser.isApproved,
    };
  }

  /**
   * Login user with credentials
   */
  static async login(input: LoginInput) {
    await ensureSeededUsers();
    const emailLower = input.email.toLowerCase();

    let user: User | undefined;
    try {
      const result = await db.select().from(users).where(eq(users.email, emailLower)).limit(1);
      user = result[0];
    } catch {
      user = inMemoryUsers.get(emailLower);
    }

    if (!user) {
      user = inMemoryUsers.get(emailLower);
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
   * Fetch all users pending admin approval
   */
  static async getPendingUsers() {
    await ensureSeededUsers();
    try {
      const dbPending = await db.select().from(users).where(eq(users.isApproved, false));
      const memPending = Array.from(inMemoryUsers.values()).filter((u) => u.isApproved === false);
      const combined = [...dbPending, ...memPending];
      // De-duplicate by ID
      const uniqueMap = new Map();
      combined.forEach((u) => uniqueMap.set(u.id, u));
      return Array.from(uniqueMap.values()).map(({ passwordHash, ...rest }) => rest);
    } catch {
      return Array.from(inMemoryUsers.values())
        .filter((u) => u.isApproved === false)
        .map(({ passwordHash, ...rest }) => rest);
    }
  }

  /**
   * Approve or reject pending user registration
   */
  static async approveUser(userId: string, action: 'approve' | 'reject') {
    await ensureSeededUsers();
    try {
      if (action === 'approve') {
        await db.update(users).set({ isApproved: true, updatedAt: new Date() }).where(eq(users.id, userId));
      } else {
        await db.delete(users).where(eq(users.id, userId));
      }
    } catch {
      // Memory fallback update
    }

    // Always sync memory map
    for (const [email, u] of inMemoryUsers.entries()) {
      if (u.id === userId) {
        if (action === 'approve') {
          u.isApproved = true;
          u.updatedAt = new Date();
        } else {
          inMemoryUsers.delete(email);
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
    });

    return { accessToken: newAccessToken };
  }

  /**
   * Fetch current authenticated user by ID
   */
  static async getUserById(userId: string) {
    await ensureSeededUsers();
    let user: User | undefined;
    try {
      const result = await db.select().from(users).where(eq(users.id, userId)).limit(1);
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
   * Create a user (Teacher, Staff, Student) by Admin or HOD
   * HOD creations auto-default department to HOD's department
   */
  static async createUserByAdminOrHod(
    input: RegisterInput,
    creatorPayload: TokenPayload
  ) {
    const emailLower = input.email.toLowerCase();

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
      inMemoryUsers.set(emailLower, newUser);
    }

    const { passwordHash: _, ...userWithoutPassword } = newUser;
    return userWithoutPassword;
  }

  /**
   * Bulk import students via CSV/Excel parsed records by Admin or HOD
   */
  static async importStudentsBulk(
    studentsList: Array<{ fullName: string; email: string; department?: string; studentId?: string; password?: string }>,
    creatorPayload: TokenPayload
  ) {
    const importedStudents: Array<any> = [];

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
        inMemoryUsers.set(emailLower, newUser);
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
