import { Context } from 'hono';
import { FeesService } from '../services/fees.service.js';
import { createFeeInvoiceSchema, razorpayVerifySchema } from '../lib/validators.js';

export class FeesController {
  static async getStudentFees(c: Context) {
    const userPayload = c.get('user');
    const feeRecords = await FeesService.getStudentFees(userPayload.userId);
    return c.json({ fees: feeRecords }, 200);
  }

  static async createRazorpayOrder(c: Context) {
    const userPayload = c.get('user');
    const { feeId } = await c.req.json();
    const order = await FeesService.createRazorpayOrder(feeId, userPayload.userId);
    return c.json({ order }, 200);
  }

  static async verifyPayment(c: Context) {
    const body = await c.req.json();
    const validated = razorpayVerifySchema.parse(body);
    const result = await FeesService.verifyPayment(
      validated.feeId,
      validated.razorpayOrderId,
      validated.razorpayPaymentId
    );
    return c.json(result, 200);
  }

  static async createFeeInvoice(c: Context) {
    const body = await c.req.json();
    const validated = createFeeInvoiceSchema.parse(body);
    const invoice = await FeesService.createFeeInvoice(validated);
    return c.json({ message: 'Fee invoice created successfully', invoice }, 201);
  }
}
