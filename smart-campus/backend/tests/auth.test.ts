import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';
import { db } from '../src/db/client.js';
import { users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

describe('Auth & Health Routes Integration Tests', () => {
  it('GET /api/health - should return 200 OK with system metadata', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.status).toBe('online');
    expect(body.system).toContain('Smart Campus Management System');
  });

  it('POST /api/auth/login - should authenticate admin user after registration', async () => {
    const adminEmail = `admin_test_${Date.now()}@smartcampus.edu`;
    try {
      await db.delete(users).where(eq(users.role, 'admin'));
    } catch {}

    // 1. Register admin
    const regRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: 'adminpassword123',
        fullName: 'Admin Test',
        role: 'admin',
      }),
    });
    expect(regRes.status).toBe(201);

    // 2. Login admin
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: adminEmail,
        password: 'adminpassword123',
      }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.accessToken).toBeDefined();
    expect(body.user.role).toBe('admin');
  });

  it('POST /api/auth/login - should fail with invalid credentials', async () => {
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@smartcampus.edu',
        password: 'wrongpassword',
      }),
    });

    expect(res.status).toBe(401);
    const body = (await res.json()) as any;
    expect(body.error).toBe('Invalid email or password');
  });

  it('POST /api/auth/register - should register a new student', async () => {
    const newStudentEmail = `student_${Date.now()}@smartcampus.edu`;
    const res = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: newStudentEmail,
        password: 'password123',
        fullName: 'Jane Doe',
        role: 'student',
        studentId: 'STU-999',
      }),
    });

    expect(res.status).toBe(201);
    const body = (await res.json()) as any;
    expect(body.user.email).toBe(newStudentEmail);
    expect(body.user.role).toBe('student');
    expect(body.accessToken).toBeDefined();
  });

  it('GET /api/auth/me - should return user profile with valid Bearer token', async () => {
    const studentEmail = `student_me_${Date.now()}@smartcampus.edu`;
    // 1. Register student
    const regRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: studentEmail,
        password: 'password123',
        fullName: 'Student Me Test',
        role: 'student',
      }),
    });
    const { accessToken } = (await regRes.json()) as any;

    // 2. Fetch /me with token
    const meRes = await app.request('/api/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    expect(meRes.status).toBe(200);
    const meBody = (await meRes.json()) as any;
    expect(meBody.user.email).toBe(studentEmail);
    expect(meBody.user.role).toBe('student');
  });

  it('GET /api/auth/me - should reject unauthorized requests without token', async () => {
    const res = await app.request('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
