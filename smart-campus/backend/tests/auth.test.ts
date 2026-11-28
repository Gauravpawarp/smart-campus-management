import { beforeAll, describe, expect, it } from 'vitest';
import { campus, pass, request, success } from './fixtures.js';
let college: Awaited<ReturnType<typeof campus>>;
beforeAll(async () => {
  college = await campus();
});
describe('Account lifecycle', () => {
  it('exposes a health endpoint', async () => {
    expect((await request('/health')).status).toBe(200);
  });
  it('provisions the first admin only through institution setup', async () => {
    const login = await success('/auth/login', 'POST', {
      email: 'admin@example.edu',
      password: pass,
      instituteCode: college.code,
    });
    expect(login.user).toMatchObject({ role: 'admin', isApproved: true, institutionId: college.id });
    const response = await request('/auth/register', 'POST', {
      email: 'other@example.edu',
      password: pass,
      role: 'admin',
      fullName: 'Second admin',
      instituteCode: college.code,
    });
    expect(response.status).toBe(403);
  });
  it('rejects invalid credentials', async () => {
    expect(
      (
        await request('/auth/login', 'POST', {
          email: 'admin@example.edu',
          password: 'incorrect',
          instituteCode: college.code,
        })
      ).status,
    ).toBe(401);
  });
  it('holds access and refresh tokens until approval', async () => {
    const email = 'pending@example.edu';
    const result = await success('/auth/register', 'POST', {
      email,
      password: pass,
      fullName: 'Pending Student',
      instituteCode: college.code,
    });
    expect(result.requiresApproval).toBe(true);
    expect(result.accessToken).toBeUndefined();
    expect(result.refreshToken).toBeUndefined();
    expect(
      (await request('/auth/login', 'POST', { email, password: pass, instituteCode: college.code })).status,
    ).toBe(403);
    await success('/auth/approve-user', 'POST', { userId: result.user.id, action: 'approve' }, college.admin);
    expect(
      (await success('/auth/login', 'POST', { email, password: pass, instituteCode: college.code }))
        .accessToken,
    ).toBeTruthy();
  });
  it('returns the current profile after refreshing the session', async () => {
    const login = await success('/auth/login', 'POST', {
      email: 'admin@example.edu',
      password: pass,
      instituteCode: college.code,
    });
    const refresh = await success('/auth/refresh', 'POST', { refreshToken: login.refreshToken });
    expect((await success('/auth/me', 'GET', undefined, refresh.accessToken)).user.email).toBe(
      'admin@example.edu',
    );
  });
  it('requires a valid bearer token for protected routes', async () => {
    expect((await request('/auth/me')).status).toBe(401);
  });
});
