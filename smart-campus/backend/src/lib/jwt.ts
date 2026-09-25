import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'smart-campus-super-secret-key-2026';
const REFRESH_SECRET = process.env.REFRESH_TOKEN_SECRET || 'smart-campus-refresh-secret-key-2026';

export interface TokenPayload {
  userId: string;
  email: string;
  role: 'admin' | 'hod' | 'teacher' | 'faculty' | 'student' | 'staff';
  department?: string | null;
  institutionId?: string | null;
  instituteCode?: string | null;
}

export function generateAccessToken(payload: TokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '1h' });
}

export function generateRefreshToken(payload: TokenPayload): string {
  return jwt.sign(payload, REFRESH_SECRET, { expiresIn: '7d' });
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, JWT_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    return jwt.verify(token, REFRESH_SECRET) as TokenPayload;
  } catch (error) {
    return null;
  }
}
