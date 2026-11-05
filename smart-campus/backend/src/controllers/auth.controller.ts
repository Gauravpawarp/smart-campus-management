import { Context } from 'hono';
import { AuthService } from '../services/auth.service.js';
import { registerSchema, loginSchema, refreshTokenSchema, bulkImportStudentsSchema } from '../lib/validators.js';

export class AuthController {
  static async departments(c: Context) {
    const userPayload = c.get('user');
    const departments = await AuthService.getDepartments(userPayload?.institutionId);
    return c.json({ departments }, 200);
  }

  static async register(c: Context) {
    try {
      const body = await c.req.json();
      const validatedData = registerSchema.parse(body);
      const result = await AuthService.register(validatedData);
      return c.json({ message: 'User registered successfully', ...result }, 201);
    } catch (err: any) {
      if (err.message.includes('already exists')) {
        return c.json({ error: err.message }, 400);
      }
      throw err;
    }
  }

  static async createUser(c: Context) {
    try {
      const creatorPayload = c.get('user');
      const body = await c.req.json();
      const validatedData = registerSchema.parse(body);
      const newUser = await AuthService.createUserByAdminOrHod(validatedData, creatorPayload);
      return c.json({ message: 'User created successfully', user: newUser }, 201);
    } catch (err: any) {
      if (err.message.includes('already exists')) {
        return c.json({ error: err.message }, 400);
      }
      throw err;
    }
  }

  static async bulkImportStudents(c: Context) {
    try {
      const creatorPayload = c.get('user');
      const body = await c.req.json();
      const validatedData = bulkImportStudentsSchema.parse(body);
      const result = await AuthService.importStudentsBulk(validatedData.students, creatorPayload);
      return c.json({ message: `Successfully imported ${result.importedCount} students`, ...result }, 201);
    } catch (err: any) {
      return c.json({ error: err.message }, 400);
    }
  }

  static async login(c: Context) {
    try {
      const body = await c.req.json();
      const validatedData = loginSchema.parse(body);
      const result = await AuthService.login(validatedData);
      return c.json({ message: 'Login successful', ...result }, 200);
    } catch (err: any) {
      if (err.message.includes('Invalid email or password')) {
        return c.json({ error: err.message }, 401);
      }
      if (err.message.includes('pending Admin approval')) {
        return c.json({ error: err.message }, 403);
      }
      throw err;
    }
  }

  static async getPendingUsers(c: Context) {
    const userPayload = c.get('user');
    const pendingUsers = await AuthService.getPendingUsers(userPayload?.institutionId);
    return c.json({ pendingUsers }, 200);
  }

  static async approveUser(c: Context) {
    const userPayload = c.get('user');
    const body = await c.req.json();
    const { userId, action } = body;
    if (!userId || !['approve', 'reject'].includes(action)) {
      return c.json({ error: 'Invalid parameters. Require userId and action (approve|reject).' }, 400);
    }
    const result = await AuthService.approveUser(userId, action, userPayload);
    return c.json({ message: `User ${action}d successfully`, ...result }, 200);
  }

  static async refresh(c: Context) {
    try {
      const body = await c.req.json();
      const validatedData = refreshTokenSchema.parse(body);
      const result = await AuthService.refresh(validatedData.refreshToken);
      return c.json(result, 200);
    } catch (err: any) {
      return c.json({ error: err.message }, 401);
    }
  }

  static async me(c: Context) {
    const userPayload = c.get('user');
    if (!userPayload) {
      return c.json({ error: 'Unauthorized' }, 401);
    }
    const user = await AuthService.getUserById(userPayload.userId, userPayload.institutionId);
    return c.json({ user }, 200);
  }
}
