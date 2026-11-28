import type { Context, Next } from 'hono';
import { verifyAccessToken, type TokenPayload } from '../lib/jwt.js';
import { fail } from '../lib/errors.js';
import { AuthService } from '../services/auth.service.js';
import { SiteConfigService } from '../services/siteConfig.service.js';
import { instituteCode } from '../lib/validators.js';

export function campusCode(c: Context) {
  return instituteCode.parse(c.req.header('x-institute-code') || c.req.query('institute') || 'DEFAULT');
}
export function actor(c: Context): TokenPayload {
  return c.get('user');
}
export function authMiddleware(roles?: TokenPayload['role'][], module?: string) {
  return async (c: Context, next: Next) => {
    const token = c.req.header('Authorization')?.match(/^Bearer (\S+)$/)?.[1];
    const payload = token && verifyAccessToken(token);
    if (!payload) fail(401, 'Sign in to continue');
    const current = await AuthService.current(payload);
    const requested = c.req.header('x-institute-code');
    if (requested && requested.toUpperCase() !== current.claims.instituteCode)
      fail(403, 'This session belongs to a different institution');
    if (roles && !roles.includes(current.claims.role)) fail(403, 'Insufficient permissions');
    if (module) await SiteConfigService.requireModule(current.claims.institutionId, module);
    c.set('user', current.claims);
    c.set('profile', current.user);
    await next();
  };
}
