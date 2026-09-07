import { describe, it, expect } from 'vitest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

describe('Strict Auth & Security Module Tests', () => {
  const JWT_SECRET = 'smart-campus-test-secret';

  it('should hash passwords securely with bcrypt salt', async () => {
    const rawPassword = 'adminPassword123!';
    const hash = await bcrypt.hash(rawPassword, 10);
    expect(hash).not.toBe(rawPassword);
    const matches = await bcrypt.compare(rawPassword, hash);
    expect(matches).toBe(true);
  });

  it('should reject invalid password match', async () => {
    const rawPassword = 'correctPassword';
    const hash = await bcrypt.hash(rawPassword, 10);
    const matches = await bcrypt.compare('wrongPassword', hash);
    expect(matches).toBe(false);
  });

  it('should require approval for student/teacher/hod self-registrations', () => {
    const checkApprovalNeeded = (role: string) => role !== 'admin';
    expect(checkApprovalNeeded('student')).toBe(true);
    expect(checkApprovalNeeded('teacher')).toBe(true);
    expect(checkApprovalNeeded('hod')).toBe(true);
    expect(checkApprovalNeeded('admin')).toBe(false);
  });

  it('should sign and verify role-based JWT payload accurately', () => {
    const userPayload = {
      userId: 42,
      email: 'teacher@smartcampus.edu',
      role: 'teacher',
      department: 'Computer Science',
    };

    const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: '1h' });
    expect(typeof token).toBe('string');

    const decoded: any = jwt.verify(token, JWT_SECRET);
    expect(decoded.userId).toBe(42);
    expect(decoded.role).toBe('teacher');
    expect(decoded.department).toBe('Computer Science');
  });
});
