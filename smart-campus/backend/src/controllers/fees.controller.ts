import type { Context } from 'hono';
import { z } from 'zod';
import { FeesService as Fees } from '../services/fees.service.js';
import { id, createFeeInvoiceSchema, razorpayVerifySchema } from '../lib/validators.js';
import { actor } from '../middleware/authMiddleware.js';
export class FeesController {
  static async getStudentFees(c: Context) {
    return c.json({ fees: await Fees.getStudentFees(actor(c)) });
  }
  static async createRazorpayOrder(c: Context) {
    const { feeId } = z.object({ feeId: id }).parse(await c.req.json());
    return c.json({ order: await Fees.createRazorpayOrder(actor(c), feeId) });
  }
  static async verifyPayment(c: Context) {
    return c.json(await Fees.verifyPayment(actor(c), razorpayVerifySchema.parse(await c.req.json())));
  }
  static async createFeeInvoice(c: Context) {
    return c.json(
      { invoice: await Fees.createFeeInvoice(actor(c), createFeeInvoiceSchema.parse(await c.req.json())) },
      201,
    );
  }
}
