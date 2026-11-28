import type { Context } from 'hono';
import { AnalyticsService } from '../services/analytics.service.js';
import { actor } from '../middleware/authMiddleware.js';
export class AnalyticsController {
  static async getAttendanceTrends(c: Context) {
    return c.json(await AnalyticsService.getAttendanceTrends(actor(c)));
  }
  static async getFeeReport(c: Context) {
    return c.json(await AnalyticsService.getFeeCollectionReport(actor(c)));
  }
  static async getDropoutRisk(c: Context) {
    return c.json(await AnalyticsService.getDropoutRiskSignals(actor(c)));
  }
}
