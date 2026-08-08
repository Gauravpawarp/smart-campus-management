import { Context } from 'hono';
import { AuthService } from '../services/auth.service.js';
import { registerSchema, loginSchema, refreshTokenSchema } from '../lib/validators.js';

export class AuthController {
  static async departments(c: Context) {
    const departments = await AuthService.getDepartments();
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
      throw err;
    }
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
    const user = await AuthService.getUserById(userPayload.userId);
    return c.json({ user }, 200);
  }
}
