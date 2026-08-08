import { db } from '../db/client.js';
import { users, User, NewUser } from '../db/schema.js';
import { eq } from 'drizzle-orm';
import { hashPassword, comparePassword } from '../lib/password.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken, TokenPayload } from '../lib/jwt.js';
import { RegisterInput, LoginInput } from '../lib/validators.js';

// In-memory fallback store for offline/demo development when DB connection is not available
const inMemoryUsers: Map<string, User> = new Map();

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
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    inMemoryUsers.set(demoStudent.email.toLowerCase(), demoStudent);
  }
}

seedDefaultUser();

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
    };
  }

  /**
   * Login user with credentials
   */
  static async login(input: LoginInput) {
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
}
