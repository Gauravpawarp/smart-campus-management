import { app } from '../src/app.js';
import { expect } from 'vitest';
import { randomUUID } from 'node:crypto';
type Role = 'admin' | 'hod' | 'teacher' | 'faculty' | 'staff' | 'student';
export const pass = 'campus-test-pass';
export function request(
  path: string,
  method = 'GET',
  body?: unknown,
  token?: string,
  headers: Record<string, string> = {},
) {
  return app.request('/api' + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
export async function success(
  path: string,
  method = 'GET',
  body?: unknown,
  token?: string,
  headers?: Record<string, string>,
) {
  const response = await request(path, method, body, token, headers);
  const data = (await response.json()) as any;
  expect(response.ok, method + ' ' + path + ' ' + JSON.stringify(data.error)).toBe(true);
  return data;
}
export async function campus(code = 'C' + randomUUID().slice(0, 8).toUpperCase()) {
  const email = 'admin@example.edu';
  const created = await success('/site-config/setup', 'POST', {
    instituteCode: code,
    systemName: 'College ' + code,
    masterPasscode: pass,
    setupKey: process.env.CAMPUS_SETUP_KEY,
    admin: { email, password: pass, fullName: 'College Admin' },
  });
  const login = await success('/auth/login', 'POST', { email, password: pass, instituteCode: code });
  return { code, id: created.institutionId, admin: login.accessToken as string };
}
export async function person(
  c: Awaited<ReturnType<typeof campus>>,
  role: Role,
  department = 'Computing',
  extra: Record<string, string> = {},
) {
  const email = extra.email ?? role + '-' + randomUUID().slice(0, 8) + '@example.edu';
  const { user } = await success(
    '/auth/create-user',
    'POST',
    { email, password: pass, role, fullName: role + ' user', department, ...extra },
    c.admin,
  );
  const login = await success('/auth/login', 'POST', { email, password: pass, instituteCode: c.code });
  return {
    id: user.id as string,
    email,
    token: login.accessToken as string,
    refresh: login.refreshToken as string,
  };
}
