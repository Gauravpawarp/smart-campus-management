import { describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import {
  generateAccessToken,
  generateRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  type TokenPayload,
} from '../lib/jwt.js';
import { comparePassword, hashPassword } from '../lib/password.js';
import { AuthService } from '../services/auth.service.js';

const payload: TokenPayload = {
  userId: randomUUID(),
  institutionId: randomUUID(),
  role: 'student',
  email: 'student@example.edu',
};
describe('Authentication primitives', () => {
  it('preserves institution and role in a signed access token', () => {
    expect(verifyAccessToken(generateAccessToken(payload))).toEqual(payload);
  });
  it('separates access and refresh tokens', () => {
    const token = generateRefreshToken(payload);
    expect(verifyRefreshToken(token)).toEqual(payload);
    expect(verifyAccessToken(token)).toBeNull();
    expect(verifyRefreshToken(generateAccessToken(payload))).toBeNull();
  });
  it('hashes passwords with individual salts and cost ten', async () => {
    const a = await hashPassword('example password');
    expect(a).toMatch(/^\$2[aby]\$10\$/);
    expect(a).not.toBe(await hashPassword('example password'));
    expect(await comparePassword('example password', a)).toBe(true);
    expect(await comparePassword('different password', a)).toBe(false);
  });
  it('requires a current approved account to refresh a signed token', async () => {
    await expect(AuthService.refresh(generateRefreshToken(payload))).rejects.toMatchObject({ status: 401 });
  });
});
