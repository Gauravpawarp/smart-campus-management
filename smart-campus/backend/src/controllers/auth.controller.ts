import type { Context } from 'hono';
import { z } from 'zod';
import { id } from '../lib/validators.js';
import { SiteConfigService } from '../services/siteConfig.service.js';
import { AuthService } from '../services/auth.service.js';
import {
  approvalSchema,
  bulkImportStudentsSchema,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
} from '../lib/validators.js';
import { actor, campusCode } from '../middleware/authMiddleware.js';

export class AuthController {
  static async departments(c: Context) {
    return c.json({ departments: await AuthService.departments(campusCode(c)) });
  }
  static async register(c: Context) {
    const input = registerSchema.parse(await c.req.json());
    return c.json(
      await AuthService.register({
        ...input,
        instituteCode: input.instituteCode ?? (input.institutionId ? undefined : campusCode(c)),
      }),
      201,
    );
  }
  static async login(c: Context) {
    const input = loginSchema.parse(await c.req.json());
    return c.json(
      await AuthService.login({
        ...input,
        instituteCode: input.instituteCode ?? (input.institutionId ? undefined : campusCode(c)),
      }),
    );
  }
  static async createUser(c: Context) {
    return c.json(
      { user: await AuthService.create(registerSchema.parse(await c.req.json()), actor(c)) },
      201,
    );
  }
  static async bulkImportStudents(c: Context) {
    const { students } = bulkImportStudentsSchema.parse(await c.req.json());
    return c.json(await AuthService.importStudents(students, actor(c)), 201);
  }
  static async getPendingUsers(c: Context) {
    return c.json({ pendingUsers: await AuthService.pending(actor(c)) });
  }
  static async approveUser(c: Context) {
    const { userId, action } = approvalSchema.parse(await c.req.json());
    return c.json(await AuthService.approve(userId, action, actor(c)));
  }
  static async refresh(c: Context) {
    return c.json(await AuthService.refresh(refreshTokenSchema.parse(await c.req.json()).refreshToken));
  }
  static async me(c: Context) {
    return c.json({ user: c.get('profile') });
  }
  static async directory(c: Context) {
    const user = actor(c);
    if (['staff', 'faculty'].includes(user.role))
      await SiteConfigService.requireModule(user.institutionId, 'library');
    return c.json({ people: await AuthService.directory(user) });
  }
  static async assignBadge(c: Context) {
    const { rfidCardId } = z
      .object({ rfidCardId: z.string().trim().min(1).max(80) })
      .parse(await c.req.json());
    return c.json({
      student: await AuthService.assignBadge(actor(c), id.parse(c.req.param('id')), rfidCardId),
    });
  }
}
