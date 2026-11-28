import { expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { attendanceSummary } from '../services/attendance.service.js';
import { recordAttendanceSchema } from '../lib/validators.js';
import { localSession } from '../lib/policy.js';
it('accepts all four statuses and rejects duplicate pupils or invalid dates', () => {
  const entries = ['present', 'absent', 'late', 'excused'].map((status) => ({
    studentId: randomUUID(),
    status,
  }));
  const roll = { sectionId: randomUUID(), date: '2026-11-27', records: entries };
  expect(recordAttendanceSchema.safeParse(roll).success).toBe(true);
  for (const invalid of [
    { date: '2026-02-31' },
    { records: [entries[0], entries[0]] },
    { records: [{ studentId: randomUUID(), status: 'away' }] },
  ])
    expect(recordAttendanceSchema.safeParse({ ...roll, ...invalid }).success).toBe(false);
});
it('applies the threshold before rounding and handles no sessions', () => {
  expect(attendanceSummary(3, 4).lowAttendance).toBe(false);
  expect(attendanceSummary(7499, 10000).lowAttendance).toBe(true);
  expect(attendanceSummary(0, 0)).toMatchObject({ percentage: null, lowAttendance: false });
});
it('maps a UTC badge timestamp to the local teaching day', () => {
  expect(localSession(new Date('2026-11-26T19:00:00Z'), 'Asia/Kolkata')).toEqual({
    day: 'Friday',
    date: '2026-11-27',
    time: '00:30',
  });
});
