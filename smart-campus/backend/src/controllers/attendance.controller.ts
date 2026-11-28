import type { Context } from 'hono';
import { AttendanceService as Attendance } from '../services/attendance.service.js';
import { actor } from '../middleware/authMiddleware.js';
import { recordAttendanceSchema, id, isoDate } from '../lib/validators.js';
export class AttendanceController {
  static async recordAttendance(c: Context) {
    const records = await Attendance.record(actor(c), recordAttendanceSchema.parse(await c.req.json()));
    return c.json({ records, count: records.length }, 201);
  }
  static async rfidWebhook(c: Context) {
    return c.json(
      await Attendance.scan(await c.req.text(), c.req.header('x-reader-id'), c.req.header('x-signature')),
    );
  }
  static async getStudentAttendance(c: Context) {
    return c.json(await Attendance.student(actor(c)));
  }
  static async session(c: Context) {
    return c.json({
      records: await Attendance.session(
        actor(c),
        id.parse(c.req.query('sectionId')),
        id.parse(c.req.query('timetableId')),
        isoDate.parse(c.req.query('date')),
      ),
    });
  }
}
