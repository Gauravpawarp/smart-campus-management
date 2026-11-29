import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { createHmac } from 'node:crypto';
import { app } from '../src/app.js';
import { campus, person, pass, request, success } from './fixtures.js';

vi.mock('pdf-parse', () => ({
  PDFParse: class {
    constructor(private readonly options: { data: Uint8Array }) {}
    async getText() {
      return {
        text: Buffer.from(this.options.data).includes(Buffer.from('NO_TEXT'))
          ? ''
          : 'Campus handbook says books may be borrowed for 14 days.',
      };
    }
    async destroy() {}
  },
}));
let c: Awaited<ReturnType<typeof campus>>,
  student: Awaited<ReturnType<typeof person>>,
  teacher: typeof student,
  staff: typeof student,
  hod: typeof student,
  faculty: typeof student;
let sectionId: string, slotId: string;
const signed = (s: string, key: string) => createHmac('sha256', key).update(s).digest('hex');
beforeAll(async () => {
  c = await campus();
  student = await person(c, 'student', 'Computing', { rfidCardId: 'badge-01' });
  teacher = await person(c, 'teacher');
  staff = await person(c, 'staff');
  hod = await person(c, 'hod');
  faculty = await person(c, 'faculty');
  const { course } = await success(
    '/academic/courses',
    'POST',
    { code: 'CS101', title: 'Algorithms', department: 'Computing' },
    c.admin,
  );
  const { section } = await success(
    '/academic/sections',
    'POST',
    { courseId: course.id, facultyId: teacher.id, semester: 'Autumn', academicYear: 2026 },
    c.admin,
  );
  sectionId = section.id;
  await success('/academic/enrollments', 'POST', { studentId: student.id, sectionId }, c.admin);
  const { slot } = await success(
    '/academic/timetable',
    'POST',
    { sectionId, roomNumber: 'R1', dayOfWeek: 'Friday', startTime: '09:00', endTime: '10:00' },
    c.admin,
  );
  slotId = slot.id;
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
describe('Campus workflows', () => {
  it('maps six roles to campus responsibilities', async () => {
    for (const [token, role] of [
      [c.admin, 'admin'],
      [student.token, 'student'],
      [teacher.token, 'teacher'],
      [faculty.token, 'faculty'],
      [staff.token, 'staff'],
      [hod.token, 'hod'],
    ]) {
      expect((await success('/auth/me', 'GET', undefined, token)).user.role).toBe(role);
    }
    expect((await request('/fees/invoice', 'POST', {}, hod.token)).status).toBe(403);
    expect((await request('/analytics/dropout-risk', 'GET', undefined, staff.token)).status).toBe(403);
  });
  it('schedules a section, rejects clashes and publishes a calculated transcript', async () => {
    const timetable = (await success('/academic/timetable', 'GET', undefined, student.token)).timetable;
    expect(timetable).toHaveLength(1);
    expect(timetable[0]).toMatchObject({ courseCode: 'CS101', roomNumber: 'R1' });
    expect(
      (
        await request(
          '/academic/timetable',
          'POST',
          { sectionId, roomNumber: 'R2', dayOfWeek: 'Friday', startTime: '09:30', endTime: '10:15' },
          c.admin,
        )
      ).status,
    ).toBe(409);
    const exam = { sectionId, studentId: student.id, examName: 'Practical', score: 82, grade: 'F' };
    expect((await request('/academic/results', 'POST', exam, faculty.token)).ok).toBe(false);
    await success('/academic/results', 'POST', exam, teacher.token);
    const { results } = await success('/academic/results/me', 'GET', undefined, student.token);
    expect(results).toContainEqual(
      expect.objectContaining({ examName: 'Practical', grade: 'A', score: '82.00' }),
    );
  });
  it('maps a signed badge scan to a scheduled class and merges roll-call and retries', async () => {
    const secret = 'isolated-reader-secret';
    vi.stubEnv(
      'RFID_READERS_JSON',
      JSON.stringify({ gate: { instituteCode: c.code, secret, roomNumber: 'R1' } }),
    );
    await success(
      '/auth/students/' + student.id + '/badge',
      'PUT',
      { rfidCardId: 'reassigned-badge' },
      hod.token,
    );
    const body = { studentCardId: 'reassigned-badge', timestamp: '2026-11-27T04:00:00Z' };
    const clock = vi.spyOn(Date, 'now').mockReturnValue(Date.parse(body.timestamp));
    const scan = () =>
      success('/attendance/webhook/rfid', 'POST', body, undefined, {
        'x-reader-id': 'gate',
        'x-signature': signed(JSON.stringify(body), secret),
      });
    const one = await scan(),
      two = await scan();
    expect(one.recordId).toBe(two.recordId);
    expect(two.duplicate).toBe(true);
    expect((await request('/attendance/webhook/rfid', 'POST', body)).status).toBe(401);
    clock.mockRestore();
    const submit = (date: string, status: string) =>
      success(
        '/attendance/record',
        'POST',
        { sectionId, timetableId: slotId, date, records: [{ studentId: student.id, status }] },
        teacher.token,
      );
    await submit('2026-11-27', 'late');
    await submit('2026-11-20', 'absent');
    await submit('2026-11-13', 'excused');
    const report = await success('/attendance/me', 'GET', undefined, student.token);
    expect(report.records).toHaveLength(3);
    expect(report.perCourse[0]).toMatchObject({
      courseCode: 'CS101',
      percentage: '50.0%',
      lowAttendance: true,
    });
  });
  it('links gateway orders to invoices and issues one receipt for captured payment', async () => {
    vi.stubEnv('RAZORPAY_KEY_ID', 'rzp_test_fixture');
    vi.stubEnv('RAZORPAY_KEY_SECRET', 'fixture-payment-key');
    let captured = false;
    const calls = vi.fn(async (url: string, options: RequestInit) => {
      if (url.endsWith('/orders')) {
        expect(JSON.parse(String(options.body)).amount).toBe(12345);
        return Response.json({ id: 'order_1', amount: 12345, currency: 'INR' });
      }
      return Response.json({
        id: 'pay_1',
        order_id: 'order_1',
        amount: 12345,
        currency: 'INR',
        status: captured ? 'captured' : 'authorized',
      });
    });
    vi.stubGlobal('fetch', calls);
    const { invoice } = await success(
      '/fees/invoice',
      'POST',
      { studentId: student.id, title: 'Library fee', amount: 123.45, dueDate: '2026-12-05' },
      c.admin,
    );
    const order = () => success('/fees/razorpay/create-order', 'POST', { feeId: invoice.id }, student.token);
    expect((await order()).order.razorpayOrderId).toBe('order_1');
    await order();
    expect(calls).toHaveBeenCalledTimes(1);
    const details = { feeId: invoice.id, razorpayOrderId: 'order_1', razorpayPaymentId: 'pay_1' };
    expect((await request('/fees/razorpay/verify', 'POST', details, student.token)).status).toBe(400);
    const payload = { ...details, razorpaySignature: signed('order_1|pay_1', 'fixture-payment-key') };
    expect((await request('/fees/razorpay/verify', 'POST', payload, student.token)).status).toBe(409);
    expect((await success('/fees/me', 'GET', undefined, student.token)).fees[0].status).toBe('pending');
    captured = true;
    const verify = () => success('/fees/razorpay/verify', 'POST', payload, student.token);
    expect((await verify()).receiptNumber).toBe((await verify()).receiptNumber);
    expect((await success('/fees/me', 'GET', undefined, student.token)).fees[0]).toMatchObject({
      status: 'paid',
      razorpayPaymentId: 'pay_1',
    });
    const second = await success(
      '/fees/invoice',
      'POST',
      { studentId: student.id, title: 'Field trip', amount: 50, dueDate: '2027-01-05' },
      c.admin,
    );
    calls.mockImplementation(async (url, options) => {
      if (options.method === 'POST') throw new TypeError('Connection closed after order creation');
      expect(new URL(url).searchParams.get('receipt')).toBe(second.invoice.id);
      return Response.json({
        items: [
          { id: 'other_order', receipt: 'different-invoice', amount: 5000, currency: 'INR' },
          { id: 'recovered_order', receipt: second.invoice.id, amount: 5000, currency: 'INR' },
        ],
      });
    });
    const recovered = await success(
      '/fees/razorpay/create-order',
      'POST',
      { feeId: second.invoice.id },
      student.token,
    );
    expect(recovered.order.razorpayOrderId).toBe('recovered_order');
  });
  it('ranks stored pgvector chunks for a paraphrase and cites only matching campus documents', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-provider');
    vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
      const body = JSON.parse(String(options.body));
      if (url.includes(':batchEmbedContents'))
        return Response.json({
          embeddings: body.requests.map((r: { content: { parts: { text: string }[] } }) => {
            const embedding = Array<number>(1536).fill(0);
            embedding[/loan|borrow|keep a text|handbook/i.test(r.content.parts[0].text) ? 0 : 1] = 1;
            return { values: embedding };
          }),
        });
      expect(body.contents[0].parts[0].text).toContain('14 days');
      return Response.json({
        candidates: [
          {
            content: {
              parts: [{ text: JSON.stringify({ answer: 'You may keep the book for 14 days.', sources: [1] }) }],
            },
          },
        ],
      });
    });
    const doc = {
      sourceModule: 'policy',
      title: 'Loans',
      content: 'A student may borrow a book for 14 days. '.repeat(60),
    };
    const indexed = await success('/ai/index', 'POST', doc, c.admin);
    expect(indexed.document.chunks).toBeGreaterThan(1);
    await success('/ai/index', 'POST', doc, c.admin);
    expect((await success('/ai/documents', 'GET', undefined, c.admin)).documents[0].chunks).toBe(
      indexed.document.chunks,
    );
    const chat = await success('/ai/chat', 'POST', { message: 'How long can I keep a text?' }, student.token);
    expect(chat.groundedIn[0].title).toBe('Loans');
    expect(chat.answer).toContain('14 days');
    expect(
      (await success('/ai/chat', 'POST', { message: 'Parking fees?' }, student.token)).fallbackTriggered,
    ).toBe(true);
    const other = await campus();
    expect(
      (await success('/ai/chat', 'POST', { message: 'Can I borrow books?' }, other.admin)).groundedIn,
    ).toEqual([]);
  });
  it('stores, indexes, lists and deletes one private PDF at a time', async () => {
    vi.stubEnv('GEMINI_API_KEY', 'test-provider');
    vi.stubEnv('SUPABASE_URL', 'https://campus.supabase.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-storage-key');
    vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    if (url.includes(':batchEmbedContents')) {
      const body = JSON.parse(String(options.body));
      return Response.json({
        embeddings: body.requests.map(() => {
          const values = Array<number>(1536).fill(0);
          values[0] = 1;
          return { values };
        }),
      });
    }
    if (url.includes('/storage/v1/object/')) {
      if (options.method === 'GET')
        return new Response(Buffer.from('%PDF-1.7 handbook'), {
          headers: { 'Content-Type': 'application/pdf' },
        });
      return Response.json({ Key: 'campus-pdfs/test.pdf' });
    }
    throw new Error('Unexpected mocked request: ' + url);
    });
    const form = new FormData();
    form.set('sourceModule', 'policy');
    form.set('title', 'Student handbook');
    form.set('file', new Blob(['%PDF-1.7 handbook'], { type: 'application/pdf' }), 'handbook.pdf');
    const response = await app.request('/api/ai/documents', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + c.admin, 'x-institute-code': c.code },
      body: form,
    });
    expect(response.status).toBe(201);
    const { document } = (await response.json()) as {
      document: { id: string; title: string; originalFileName: string; chunks: number };
    };
    expect(document).toMatchObject({ title: 'Student handbook', originalFileName: 'handbook.pdf', chunks: 1 });
    const listed = await success('/ai/documents', 'GET', undefined, c.admin);
    expect(listed.documents).toContainEqual(
      expect.objectContaining({ documentId: document.id, originalFileName: 'handbook.pdf' }),
    );
    const otherCampus = await campus();
    expect((await success('/ai/documents', 'GET', undefined, otherCampus.admin)).documents).toEqual([]);
    expect((await success('/ai/documents/' + document.id, 'DELETE', undefined, c.admin)).deleted).toBe(true);
    expect(
      (await success('/ai/documents', 'GET', undefined, c.admin)).documents.some(
        (row: { documentId?: string }) => row.documentId === document.id,
      ),
    ).toBe(false);
  });
  it('rejects PDF uploads from non-admin campus users', async () => {
    const response = await request('/ai/documents', 'POST', {}, student.token);
    expect(response.status).toBe(403);
  });
  it('rejects invalid PDFs and PDFs without extractable text', async () => {
    async function upload(bytes: string) {
      const form = new FormData();
      form.set('sourceModule', 'policy');
      form.set('title', 'Test PDF');
      form.set('file', new Blob([bytes], { type: 'application/pdf' }), 'test.pdf');
      return app.request('/api/ai/documents', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + c.admin, 'x-institute-code': c.code },
        body: form,
      });
    }
    expect((await upload('not a PDF')).status).toBe(400);
    expect((await upload('%PDF-1.7 NO_TEXT')).status).toBe(422);
  });
  it('protects the last hostel bed and book copy, including duplicate returns', async () => {
    const other = await person(c, 'student');
    const { room } = await success(
      '/campus/hostel/rooms',
      'POST',
      { roomNumber: 'B1', block: 'North', capacity: 1 },
      c.admin,
    );
    const allocate = (studentId: string) =>
      request('/campus/hostel/allocate', 'POST', { roomId: room.id, studentId }, c.admin);
    expect(
      (await Promise.all([allocate(student.id), allocate(other.id)])).map((r) => r.status).sort(),
    ).toEqual([201, 409]);
    const { book } = await success(
      '/campus/library/books',
      'POST',
      { title: 'Discrete Mathematics', author: 'Campus Faculty', totalCopies: 1 },
      c.admin,
    );
    const issue = (studentId: string) =>
      request(
        '/campus/library/issue',
        'POST',
        { bookId: book.id, studentId, dueDate: '2027-01-01' },
        staff.token,
      );
    const responses = await Promise.all([issue(student.id), issue(other.id)]);
    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    const loan = ((await responses.find((r) => r.status === 201)!.json()) as any).result;
    for (let i = 0; i < 2; i++)
      await success('/campus/library/return', 'POST', { issueId: loan.id }, faculty.token);
    expect(
      (await success('/campus/library/books?q=Discrete', 'GET', undefined, student.token)).books[0]
        .availableCopies,
    ).toBe(1);
    expect(
      (await success('/campus/hostel/rooms', 'GET', undefined, student.token)).rooms[0].occupiedCount,
    ).toBe(1);
  });
  it('derives risk from attendance or marks and limits the report to the advisor’s scope', async () => {
    const record = { sectionId, studentId: student.id, examName: 'Practical', score: 32 };
    await success('/academic/results', 'POST', record, teacher.token);
    const report = () => success('/analytics/dropout-risk', 'GET', undefined, hod.token);
    expect((await report()).flaggedStudents[0].reasons).toContain('Mean exam score below 40%');
    const different = await person(c, 'hod', 'History');
    expect(
      (await success('/analytics/dropout-risk', 'GET', undefined, different.token)).flaggedStudents,
    ).toEqual([]);
    await success('/academic/results', 'POST', { ...record, score: 82 }, teacher.token);
    await success(
      '/attendance/record',
      'POST',
      {
        sectionId,
        timetableId: slotId,
        date: '2026-11-20',
        records: [{ studentId: student.id, status: 'present' }],
      },
      teacher.token,
    );
    expect((await report()).flaggedStudents).toHaveLength(0);
    expect(
      (await success('/analytics/attendance-trends', 'GET', undefined, hod.token)).sectionTrends[0].course,
    ).toBe('CS101');
    const before = await success('/analytics/fee-report', 'GET', undefined, c.admin);
    await success(
      '/fees/invoice',
      'POST',
      { studentId: student.id, title: 'Lab fee', amount: 250, dueDate: '2027-01-01' },
      c.admin,
    );
    const fees = await success('/analytics/fee-report', 'GET', undefined, c.admin);
    expect(Number(fees.totalPending)).toBe(Number(before.totalPending) + 250);
    expect(fees.totalCollected).toBe(before.totalCollected);
  });
  it('allows HOD approval only for pending department members', async () => {
    const pending = await success('/auth/register', 'POST', {
      fullName: 'Pending Teacher',
      role: 'teacher',
      department: 'Computing',
      email: 'pending@example.edu',
      password: pass,
      instituteCode: c.code,
    });
    expect(
      (await success('/auth/pending-users', 'GET', undefined, hod.token)).pendingUsers.map(
        (u: { id: string }) => u.id,
      ),
    ).toContain(pending.user.id);
    await success('/auth/approve-user', 'POST', { userId: pending.user.id, action: 'approve' }, hod.token);
    expect(
      (await request('/auth/approve-user', 'POST', { userId: pending.user.id, action: 'reject' }, hod.token))
        .status,
    ).toBe(404);
    expect(
      (
        await success('/auth/login', 'POST', {
          email: pending.user.email,
          password: pass,
          instituteCode: c.code,
        })
      ).user.isApproved,
    ).toBe(true);
  });
  it('imports students atomically and supplies unique initial credentials', async () => {
    const students = [
      { email: 'import1@example.edu', fullName: 'First Student' },
      { email: 'import2@example.edu', fullName: 'Second Student' },
    ];
    const result = await success('/auth/import-students', 'POST', { students }, hod.token);
    expect(result.importedCount).toBe(2);
    expect(result.students[0].department).toBe('Computing');
    expect(result.credentials[0].password).not.toBe(result.credentials[1].password);
    const conflict = [{ email: 'rollback@example.edu', fullName: 'Rollback Student' }, students[0]];
    expect((await request('/auth/import-students', 'POST', { students: conflict }, hod.token)).status).toBe(
      409,
    );
    expect(
      (
        await success(
          '/auth/create-user',
          'POST',
          { ...conflict[0], password: pass, role: 'student' },
          hod.token,
        )
      ).user.isApproved,
    ).toBe(true);
  });
});
