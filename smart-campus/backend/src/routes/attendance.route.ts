import { Hono } from 'hono';
import { AttendanceController } from '../controllers/attendance.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const attendanceRoute = new Hono();

// Manual Faculty Entry
attendanceRoute.post('/record', authMiddleware(['faculty', 'admin']), AttendanceController.recordAttendance);

// Hardware RFID / Biometric Integration Webhook Endpoint (Unprotected / Signature protected)
attendanceRoute.post('/webhook/rfid', AttendanceController.rfidWebhook);

// Student Attendance Retrieval
attendanceRoute.get('/me', authMiddleware(), AttendanceController.getStudentAttendance);
