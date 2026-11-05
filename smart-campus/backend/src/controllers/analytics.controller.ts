import { Context } from 'hono';
import { AnalyticsService } from '../services/analytics.service.js';

export class AnalyticsController {
  static async getAttendanceTrends(c: Context) {
    const userPayload = c.get('user');
    const data = await AnalyticsService.getAttendanceTrends(userPayload?.institutionId);
    return c.json(data, 200);
  }

  static async getFeeReport(c: Context) {
    const userPayload = c.get('user');
    const data = await AnalyticsService.getFeeCollectionReport(userPayload?.institutionId);
    return c.json(data, 200);
  }

  static async getDropoutRisk(c: Context) {
    const userPayload = c.get('user');
    const data = await AnalyticsService.getDropoutRiskSignals(userPayload?.institutionId);
    return c.json(data, 200);
  }
}
