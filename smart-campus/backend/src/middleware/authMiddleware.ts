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

    // Attach user payload and institution context to request context
    c.set('user', payload);
    if (payload.institutionId) {
      c.set('institutionId', payload.institutionId);
    }
    await next();
  };
}

export function getTenantContext(c: Context): { user: TokenPayload; institutionId: string } {
  const user = c.get('user') as TokenPayload | undefined;
  if (!user) {
    throw new Error('Authentication required');
  }
  const institutionId = user.institutionId || (c.get('institutionId') as string) || 'default-institution-id';
  return { user, institutionId };
}
