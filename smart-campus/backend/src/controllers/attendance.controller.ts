import { Context } from 'hono';
import { AttendanceService } from '../services/attendance.service.js';
import { recordAttendanceSchema, rfidWebhookSchema } from '../lib/validators.js';

export class AttendanceController {
  static async recordAttendance(c: Context) {
    const userPayload = c.get('user');
    const body = await c.req.json();
    const validated = recordAttendanceSchema.parse(body);

    const result = await AttendanceService.recordAttendance(
      validated.sectionId,
      validated.date,
      validated.records,
      userPayload.userId,
      userPayload.institutionId
    );
    return c.json({ message: 'Attendance recorded successfully', count: result.length, records: result }, 201);
  }

  static async rfidWebhook(c: Context) {
    const body = await c.req.json();
    const validated = rfidWebhookSchema.parse(body);
    const result = await AttendanceService.handleRfidWebhook(
      validated.studentCardId,
      validated.sectionId,
      validated.timestamp
    );
    return c.json(result, 200);
  }

  static async getStudentAttendance(c: Context) {
    const userPayload = c.get('user');
    const data = await AttendanceService.getStudentAttendance(userPayload.userId, userPayload.institutionId);
    return c.json(data, 200);
  }
}
