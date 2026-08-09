import { describe, it, expect } from 'vitest';
import { app } from '../src/app.js';

describe('Smart Campus Core Modules End-to-End Suite', () => {
  let studentToken: string;
  let adminToken: string;

  it('1. Auth Module - Login & Token Generation', async () => {
    // Student Login
    const sRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'student@smartcampus.edu', password: 'student123' }),
    });
    expect(sRes.status).toBe(200);
    const sBody = (await sRes.json()) as any;
    studentToken = sBody.accessToken;

    // Admin Login
    const aRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@smartcampus.edu', password: 'admin123' }),
    });
    expect(aRes.status).toBe(200);
    const aBody = (await aRes.json()) as any;
    adminToken = aBody.accessToken;
  });

  it('2. Academic Module - List Courses & Fetch Student Timetable', async () => {
    const cRes = await app.request('/api/academic/courses', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(cRes.status).toBe(200);
    const cBody = (await cRes.json()) as any;
    expect(cBody.courses.length).toBeGreaterThan(0);

    const tRes = await app.request('/api/academic/timetable', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(tRes.status).toBe(200);
    const tBody = (await tRes.json()) as any;
    expect(tBody.timetable.length).toBeGreaterThan(0);
  });

  it('3. Attendance Module - Fetch Percentage & RFID Webhook Test', async () => {
    const attRes = await app.request('/api/attendance/me', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(attRes.status).toBe(200);
    const attBody = (await attRes.json()) as any;
    expect(attBody.summary.percentage).toBeDefined();

    // RFID Webhook Ingestion
    const rfidRes = await app.request('/api/attendance/webhook/rfid', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        studentCardId: 'RFID-CARD-8842',
        sectionId: '11111111-1111-1111-1111-111111111111',
      }),
    });
    expect(rfidRes.status).toBe(200);
    const rfidBody = (await rfidRes.json()) as any;
    expect(rfidBody.mode).toBe('RFID_WEBHOOK_EVENT');
  });

  it('4. Fee & Finance Module - Dues Dashboard & Razorpay Order', async () => {
    const feeRes = await app.request('/api/fees/me', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(feeRes.status).toBe(200);
    const feeBody = (await feeRes.json()) as any;
    expect(feeBody.fees.length).toBeGreaterThan(0);

    // Razorpay Order Creation
    const rzpRes = await app.request('/api/fees/razorpay/create-order', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ feeId: feeBody.fees[0].id }),
    });
    expect(rzpRes.status).toBe(200);
    const rzpBody = (await rzpRes.json()) as any;
    expect(rzpBody.order.razorpayOrderId).toBeDefined();
  });

  it('5. AI Assistant RAG Module - Grounded Query & Not Confident Fallback', async () => {
    // Grounded Query
    const aiRes = await app.request('/api/ai/chat', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: 'What is the attendance criteria policy?' }),
    });
    expect(aiRes.status).toBe(200);
    const aiBody = (await aiRes.json()) as any;
    expect(aiBody.answer).toContain('75% attendance');
    expect(aiBody.fallbackTriggered).toBe(false);

    // Fallback Query
    const fallbackRes = await app.request('/api/ai/chat', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${studentToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ message: 'What is the secret secret formula of krabby patty?' }),
    });
    expect(fallbackRes.status).toBe(200);
    const fbBody = (await fallbackRes.json()) as any;
    expect(fbBody.fallbackTriggered).toBe(true);
    expect(fbBody.answer).toContain('not confident');
  });

  it('6. Hostel & Library Module - Room Availability & Book List', async () => {
    const roomRes = await app.request('/api/campus/hostel/rooms', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(roomRes.status).toBe(200);

    const bookRes = await app.request('/api/campus/library/books', {
      headers: { Authorization: `Bearer ${studentToken}` },
    });
    expect(bookRes.status).toBe(200);
  });

  it('7. Analytics & Dropout Risk Module - Risk Signals Report', async () => {
    const riskRes = await app.request('/api/analytics/dropout-risk', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(riskRes.status).toBe(200);
    const riskBody = (await riskRes.json()) as any;
    expect(riskBody.flaggedStudents.length).toBeGreaterThan(0);
  });

  it('8. Universal Auth & Admin Approval Workflow', async () => {
    // 1. Register a new student (starts as pending)
    const regRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'pendingstudent@smartcampus.edu',
        password: 'pass1234',
        fullName: 'Pending Student',
        role: 'student',
        department: 'Computer Science',
      }),
    });
    expect(regRes.status).toBe(201);
    const regBody = (await regRes.json()) as any;
    expect(regBody.requiresApproval).toBe(true);

    // 2. Try to log in with pending user -> should be rejected with 403
    const blockedRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'pendingstudent@smartcampus.edu', password: 'pass1234' }),
    });
    expect(blockedRes.status).toBe(403);
    const blockedBody = (await blockedRes.json()) as any;
    expect(blockedBody.error).toContain('pending Admin approval');

    // 3. Admin fetches pending users list
    const pendingListRes = await app.request('/api/auth/pending-users', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(pendingListRes.status).toBe(200);
    const pendingListBody = (await pendingListRes.json()) as any;
    const targetUser = pendingListBody.pendingUsers.find((u: any) => u.email === 'pendingstudent@smartcampus.edu');
    expect(targetUser).toBeDefined();

    // 4. Admin approves user
    const approveRes = await app.request('/api/auth/approve-user', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${adminToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId: targetUser.id, action: 'approve' }),
    });
    expect(approveRes.status).toBe(200);

    // 5. User logs in now -> success 200
    const approvedLoginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'pendingstudent@smartcampus.edu', password: 'pass1234' }),
    });
    expect(approvedLoginRes.status).toBe(200);
  });

  it('9. HOD Teacher Creation & Bulk Student CSV Import', async () => {
    // 1. HOD Login
    const hLoginRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'hod@smartcampus.edu', password: 'hod123' }),
    });
    expect(hLoginRes.status).toBe(200);
    const hodBody = (await hLoginRes.json()) as any;
    const hodToken = hodBody.accessToken;

    // 2. HOD creates a Teacher -> auto-assigned to HOD department
    const createTeacherRes = await app.request('/api/auth/create-user', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hodToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: 'shannon@smartcampus.edu',
        password: 'pass1234',
        fullName: 'Prof. Claude Shannon',
        role: 'teacher',
      }),
    });
    expect(createTeacherRes.status).toBe(201);
    const teacherBody = (await createTeacherRes.json()) as any;
    expect(teacherBody.user.role).toBe('teacher');
    expect(teacherBody.user.department).toBe('Computer Science');
    expect(teacherBody.user.isApproved).toBe(true);

    // 3. HOD bulk imports students
    const importRes = await app.request('/api/auth/import-students', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${hodToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        students: [
          { fullName: 'Student Alpha', email: 'alpha@smartcampus.edu' },
          { fullName: 'Student Beta', email: 'beta@smartcampus.edu' },
          { fullName: 'Student Gamma', email: 'gamma@smartcampus.edu' },
        ],
      }),
    });
    expect(importRes.status).toBe(201);
    const importBody = (await importRes.json()) as any;
    expect(importBody.importedCount).toBe(3);
    expect(importBody.students[0].department).toBe('Computer Science');
  });
});
