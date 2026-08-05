import { Context } from 'hono';
import { AnalyticsService } from '../services/analytics.service.js';

export class AnalyticsController {
  static async getAttendanceTrends(c: Context) {
    const data = await AnalyticsService.getAttendanceTrends();
    return c.json(data, 200);
  }

  static async getFeeReport(c: Context) {
    const data = await AnalyticsService.getFeeCollectionReport();
    return c.json(data, 200);
  }

  static async getDropoutRisk(c: Context) {
    const data = await AnalyticsService.getDropoutRiskSignals();
    return c.json(data, 200);
  }
}
