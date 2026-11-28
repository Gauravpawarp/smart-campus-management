import { beforeAll, describe, expect, it } from 'vitest';
import { campus, person, pass, request, success } from './fixtures.js';
import { db } from '../src/db/client.js';
import { siteConfigTable } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';
let a: Awaited<ReturnType<typeof campus>>,
  b: typeof a,
  studentA: Awaited<ReturnType<typeof person>>,
  studentB: typeof studentA;
beforeAll(async () => {
  a = await campus();
  b = await campus();
  studentA = await person(a, 'student');
  studentB = await person(b, 'student');
});
describe('Institution boundaries', () => {
  it('stores a passcode hash and serves only public branding', async () => {
    const view = await success('/site-config?institute=' + a.code);
    expect(view.data.masterPasscode).toBeUndefined();
    const [row] = await db.select().from(siteConfigTable).where(eq(siteConfigTable.institutionId, a.id));
    expect(row.masterPasscode).toMatch(/^\$2[aby]\$/);
  });
  it('denies an anonymous change to configured branding', async () => {
    expect(
      (await request('/site-config?institute=' + a.code, 'PUT', { systemName: 'New name' })).status,
    ).toBe(403);
    expect((await success('/site-config?institute=' + a.code)).data.systemName).toBe('College ' + a.code);
  });
  it('scopes passcode-backed updates and module enforcement to the current campus', async () => {
    expect(
      (await request('/site-config/verify-passcode?institute=' + a.code, 'POST', { passcode: 'incorrect' }))
        .status,
    ).toBe(401);
    await success('/site-config/verify-passcode?institute=' + a.code, 'POST', { passcode: pass });
    const modules = (await success('/site-config?institute=' + a.code)).data.modules.map(
      (m: { id: string }) => ({ ...m, enabled: m.id !== 'attendance' }),
    );
    await success(
      '/site-config?institute=' + a.code,
      'PUT',
      { modules, systemName: 'Renamed college' },
      undefined,
      { 'x-master-passcode': pass },
    );
    expect((await request('/attendance/me', 'GET', undefined, studentA.token)).status).toBe(403);
    expect((await request('/attendance/me', 'GET', undefined, studentB.token)).status).toBe(200);
    expect((await success('/site-config?institute=' + b.code)).data.systemName).toBe('College ' + b.code);
  });
  it('supports the same email across institutions and rejects duplicates within one', async () => {
    for (const c of [a, b])
      await success('/auth/register', 'POST', {
        email: 'shared@example.edu',
        password: pass,
        fullName: 'Shared email',
        instituteCode: c.code,
      });
    expect(
      (
        await request('/auth/register', 'POST', {
          email: 'SHARED@example.edu',
          password: pass,
          fullName: 'Duplicate',
          instituteCode: a.code,
        })
      ).status,
    ).toBe(409);
  });
  it('enforces tenant and department scope on approval writes', async () => {
    const pending = await success('/auth/register', 'POST', {
      fullName: 'Pending applicant',
      role: 'student',
      department: 'Physics',
      email: 'pending@example.edu',
      password: pass,
      instituteCode: b.code,
    });
    const hod = await person(b, 'hod', 'Computing');
    for (const token of [a.admin, hod.token]) {
      expect(
        (await request('/auth/approve-user', 'POST', { userId: pending.user.id, action: 'approve' }, token))
          .status,
      ).toBe(404);
    }
    expect(
      (await success('/auth/pending-users', 'GET', undefined, b.admin)).pendingUsers.map(
        (s: { id: string }) => s.id,
      ),
    ).toContain(pending.user.id);
  });
  it('rejects a payment order for another student or institution', async () => {
    const { invoice } = await success(
      '/fees/invoice',
      'POST',
      { title: 'Tuition', studentId: studentB.id, amount: 500, dueDate: '2027-01-01' },
      b.admin,
    );
    expect(
      (await request('/fees/razorpay/create-order', 'POST', { feeId: invoice.id }, studentA.token)).status,
    ).toBe(404);
    expect(
      (
        await request(
          '/fees/invoice',
          'POST',
          { title: 'Tuition', studentId: studentB.id, amount: 500, dueDate: '2027-01-01' },
          a.admin,
        )
      ).status,
    ).toBe(404);
  });
});
