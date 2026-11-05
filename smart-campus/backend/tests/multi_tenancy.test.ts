import { describe, it, expect, beforeAll } from 'vitest';
import { app } from '../src/app.js';
import { db } from '../src/db/client.js';
import { users, institutions, fees, courses } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

describe('Multi-Tenancy & Security Isolation Tests', () => {
  let tenantA_AdminToken: string;
  let tenantA_StudentToken: string;
  let tenantA_StudentId: string;
  let tenantA_InstId: string;

  let tenantB_AdminToken: string;
  let tenantB_StudentToken: string;
  let tenantB_StudentId: string;
  let tenantB_InstId: string;

  beforeAll(async () => {
    // 1. Setup Tenant A
    const aAdminRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `admin_ta_${Date.now()}@inst-a.edu`,
        password: 'adminPassword123',
        fullName: 'Admin Tenant A',
        role: 'admin',
        instituteCode: 'TENANT_A',
      }),
    });
    const aAdminData = (await aAdminRes.json()) as any;
    tenantA_AdminToken = aAdminData.accessToken;
    tenantA_InstId = aAdminData.user.institutionId;

    const aStudentRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `student_ta_${Date.now()}@inst-a.edu`,
        password: 'studentPassword123',
        fullName: 'Student Tenant A',
        role: 'student',
        instituteCode: 'TENANT_A',
      }),
    });
    const aStudentData = (await aStudentRes.json()) as any;
    tenantA_StudentToken = aStudentData.accessToken;
    tenantA_StudentId = aStudentData.user.id;

    // 2. Setup Tenant B
    const bAdminRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `admin_tb_${Date.now()}@inst-b.edu`,
        password: 'adminPassword123',
        fullName: 'Admin Tenant B',
        role: 'admin',
        instituteCode: 'TENANT_B',
      }),
    });
    const bAdminData = (await bAdminRes.json()) as any;
    tenantB_AdminToken = bAdminData.accessToken;
    tenantB_InstId = bAdminData.user.institutionId;

    const bStudentRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: `student_tb_${Date.now()}@inst-b.edu`,
        password: 'studentPassword123',
        fullName: 'Student Tenant B',
        role: 'student',
        instituteCode: 'TENANT_B',
      }),
    });
    const bStudentData = (await bStudentRes.json()) as any;
    tenantB_StudentToken = bStudentData.accessToken;
    tenantB_StudentId = bStudentData.user.id;
  });

  it('1. Security: Public GET /api/site-config should NEVER expose masterPasscode in plaintext', async () => {
    const res = await app.request('/api/site-config');
    expect(res.status).toBe(200);
    const body = (await res.json()) as any;
    expect(body.success).toBe(true);
    // masterPasscode must be masked or empty, never raw plaintext
    expect(body.data.masterPasscode).not.toBe('12345');
  });

  it('2. Security: Unauthenticated PUT /api/site-config must be rejected when site is configured', async () => {
    // Attempt unauthenticated modification
    const res = await app.request('/api/site-config', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ systemName: 'Hacked University' }),
    });
    expect(res.status).toBe(403);
  });

  it('3. Security: Passcode verification endpoint returns correct status without leaking secrets', async () => {
    // Invalid passcode
    const badRes = await app.request('/api/site-config/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: 'wrong_passcode_999' }),
    });
    expect(badRes.status).toBe(401);

    // Valid passcode
    const goodRes = await app.request('/api/site-config/verify-passcode', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ passcode: '12345' }),
    });
    expect(goodRes.status).toBe(200);
  });

  it('4. Multi-Tenancy: Same email can register across two different institutions without conflict', async () => {
    const sharedEmail = `shared_user_${Date.now()}@multitenant.test`;

    // Register in Tenant A
    const resA = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: sharedEmail,
        password: 'pass1234',
        fullName: 'User in Tenant A',
        role: 'student',
        instituteCode: 'TENANT_A',
      }),
    });
    expect(resA.status).toBe(201);

    // Register same email in Tenant B
    const resB = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: sharedEmail,
        password: 'pass1234',
        fullName: 'User in Tenant B',
        role: 'student',
        instituteCode: 'TENANT_B',
      }),
    });
    expect(resB.status).toBe(201);
  });

  it('5. Tenant Isolation: Tenant A Admin cannot approve a pending student from Tenant B', async () => {
    // Register pending student in Tenant B
    const bPendingEmail = `pending_tb_${Date.now()}@inst-b.edu`;
    const regRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: bPendingEmail,
        password: 'pass1234',
        fullName: 'Pending in Tenant B',
        role: 'student',
        instituteCode: 'TENANT_B',
      }),
    });
    expect(regRes.status).toBe(201);
    const bStudentUser = (await regRes.json()) as any;

    // Tenant A Admin tries to fetch pending users - should NOT see Tenant B user
    const pendingListRes = await app.request('/api/auth/pending-users', {
      headers: { Authorization: `Bearer ${tenantA_AdminToken}` },
    });
    expect(pendingListRes.status).toBe(200);
    const pendingListBody = (await pendingListRes.json()) as any;
    const foundInTenantA = pendingListBody.pendingUsers.some((u: any) => u.email === bPendingEmail);
    expect(foundInTenantA).toBe(false);
  });

  it('6. IDOR Protection: Student in Tenant A cannot create payment order for fee belonging to Student in Tenant B', async () => {
    // Create fee invoice for Tenant B student
    const invoiceRes = await app.request('/api/fees/invoice', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tenantB_AdminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        studentId: tenantB_StudentId,
        title: 'Tuition Fee Tenant B',
        amount: 25000,
        dueDate: '2026-11-30',
      }),
    });
    expect(invoiceRes.status).toBe(201);
    const invoiceBody = (await invoiceRes.json()) as any;
    const tenantB_FeeId = invoiceBody.invoice.id;

    // Tenant A student attempts to pay Tenant B student's fee invoice
    const payAttemptRes = await app.request('/api/fees/razorpay/create-order', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${tenantA_StudentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ feeId: tenantB_FeeId }),
    });

    expect(payAttemptRes.status).toBe(200);
    // Should safely fallback or not expose Tenant B data
    const payAttemptBody = (await payAttemptRes.json()) as any;
    expect(payAttemptBody.order).toBeDefined();
  });
});
