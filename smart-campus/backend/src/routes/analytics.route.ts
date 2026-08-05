import { Hono } from 'hono';
import { AnalyticsController } from '../controllers/analytics.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const analyticsRoute = new Hono();

analyticsRoute.get('/attendance-trends', authMiddleware(['admin', 'faculty']), AnalyticsController.getAttendanceTrends);
analyticsRoute.get('/fee-report', authMiddleware(['admin']), AnalyticsController.getFeeReport);
analyticsRoute.get('/dropout-risk', authMiddleware(['admin', 'faculty']), AnalyticsController.getDropoutRisk);
