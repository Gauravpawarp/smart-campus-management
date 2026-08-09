import { Context, Next } from 'hono';
import { verifyAccessToken, TokenPayload } from '../lib/jwt.js';

export interface AuthenticatedContext extends Context {
  user?: TokenPayload;
}

export function authMiddleware(allowedRoles?: ('admin' | 'hod' | 'teacher' | 'faculty' | 'student' | 'staff')[]) {
  return async (c: Context, next: Next) => {
    const authHeader = c.req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return c.json({ error: 'Unauthorized: Missing or invalid token format' }, 401);
    }

    const token = authHeader.split(' ')[1];
    const payload = verifyAccessToken(token);

    if (!payload) {
      return c.json({ error: 'Unauthorized: Token is invalid or expired' }, 401);
    }

    // Role-based access control check
    if (allowedRoles && allowedRoles.length > 0) {
      if (!allowedRoles.includes(payload.role)) {
        return c.json({ error: 'Forbidden: Insufficient permissions for this resource' }, 403);
      }
    }

    // Attach user payload to request context
    c.set('user', payload);
    await next();
  };
}
