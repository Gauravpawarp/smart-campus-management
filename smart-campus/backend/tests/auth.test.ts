import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Auth & Health Routes Integration Tests', () => {
  it('GET /api/health - should return 200 OK with system metadata', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.status).toBe('online');
    expect(body.system).toContain('Smart Campus Management System');
  });

  it('POST /api/auth/login - should authenticate seed admin user', async () => {
    const res = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'admin@smartcampus.edu',
        password: 'admin123',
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
    // 1. Login to get token
    const loginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'student@smartcampus.edu',
        password: 'student123',
      }),
    });
    const { accessToken } = (await loginRes.json()) as any;

    // 2. Fetch /me with token
    const meRes = await app.request('/api/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    expect(meRes.status).toBe(200);
    const meBody = (await meRes.json()) as any;
    expect(meBody.user.email).toBe('student@smartcampus.edu');
    expect(meBody.user.role).toBe('student');
  });

  it('GET /api/auth/me - should reject unauthorized requests without token', async () => {
    const res = await app.request('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
