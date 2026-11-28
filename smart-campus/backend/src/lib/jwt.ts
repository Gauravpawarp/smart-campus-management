import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { roleEnum } from '../db/schema.js';
import { fail } from './errors.js';

const claims = z.object({
  userId: z.string().uuid(),
  institutionId: z.string().uuid(),
  email: z.string().email(),
  role: z.enum(roleEnum.enumValues),
  department: z.string().nullable().optional(),
  instituteCode: z.string().optional(),
});
export type TokenPayload = z.infer<typeof claims>;

function secret(kind: 'access' | 'refresh') {
  const key = process.env[kind === 'access' ? 'JWT_SECRET' : 'REFRESH_TOKEN_SECRET'];
  if (!key || key.length < 32)
    fail(503, 'Configure distinct access and refresh signing secrets of at least 32 characters');
  if (process.env.JWT_SECRET === process.env.REFRESH_TOKEN_SECRET)
    fail(503, 'Token signing secrets must be distinct');
  return key;
}

export function generateAccessToken(user: TokenPayload) {
  return jwt.sign(user, secret('access'), { expiresIn: '1h', algorithm: 'HS256', audience: 'campus-access' });
}
export function generateRefreshToken(user: TokenPayload) {
  return jwt.sign(user, secret('refresh'), {
    expiresIn: '7d',
    algorithm: 'HS256',
    audience: 'campus-refresh',
  });
}
function verify(token: string, kind: 'access' | 'refresh'): TokenPayload | null {
  const key = secret(kind);
  try {
    return claims.parse(jwt.verify(token, key, { algorithms: ['HS256'], audience: 'campus-' + kind }));
  } catch {
    return null;
  }
}
export const verifyAccessToken = (token: string) => verify(token, 'access');
export const verifyRefreshToken = (token: string) => verify(token, 'refresh');
