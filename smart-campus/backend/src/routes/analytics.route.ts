import { Hono } from 'hono';
import { AnalyticsController } from '../controllers/analytics.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
export const analyticsRoute = new Hono();
const advisors = authMiddleware(['admin', 'hod', 'faculty'], 'analytics');
analyticsRoute.get('/attendance-trends', advisors, AnalyticsController.getAttendanceTrends);
analyticsRoute.get('/fee-report', authMiddleware(['admin'], 'analytics'), AnalyticsController.getFeeReport);
analyticsRoute.get('/dropout-risk', advisors, AnalyticsController.getDropoutRisk);
