import { createHmac } from 'node:crypto';
import { and, eq, desc } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { fees } from '../db/schema.js';
import { fail, required } from '../lib/errors.js';
import type { TokenPayload } from '../lib/jwt.js';
import { requireStudent } from './academic.service.js';
import { secureMatch } from './siteConfig.service.js';
import { createFeeInvoiceSchema, razorpayVerifySchema } from '../lib/validators.js';

function credentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !/^rzp_(test|live)_/.test(keyId) || !secret || secret.startsWith('your_'))
    fail(503, 'Razorpay is not configured for this campus');
  return { keyId, secret };
}
async function gateway(path: string, method: 'GET' | 'POST', body?: object) {
  const { keyId, secret } = credentials();
  const response = await fetch('https://api.razorpay.com/v1/' + path, {
    method,
    signal: AbortSignal.timeout(15000),
    headers: {
      Authorization: 'Basic ' + Buffer.from(keyId + ':' + secret).toString('base64'),
      'Content-Type': 'application/json',
    },
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => fail(502, 'Razorpay is unavailable. Try again.'));
  if (!response.ok) fail(502, 'Razorpay could not complete this request');
  return response.json();
}
export function validSignature(storedOrder: string, payment: string, signature: string, secret: string) {
  return (
    /^[a-f0-9]{64}$/i.test(signature) &&
    secureMatch(
      createHmac('sha256', secret)
        .update(storedOrder + '|' + payment)
        .digest('hex'),
      signature.toLowerCase(),
    )
  );
}
function owned(actor: TokenPayload, feeId: string) {
  return and(
    eq(fees.id, feeId),
    eq(fees.studentId, actor.userId),
    eq(fees.institutionId, actor.institutionId),
  );
}
export class FeesService {
  static async getStudentFees(actor: TokenPayload) {
    const rows = await db
      .select()
      .from(fees)
      .where(and(eq(fees.studentId, actor.userId), eq(fees.institutionId, actor.institutionId)))
      .orderBy(desc(fees.createdAt));
    return rows.map((f) => ({ ...f, receiptNumber: f.status === 'paid' ? 'RCPT-' + f.id : null }));
  }
  static async createFeeInvoice(actor: TokenPayload, input: z.infer<typeof createFeeInvoiceSchema>) {
    await requireStudent(input.studentId, actor.institutionId);
    return (
      await db
        .insert(fees)
        .values({ ...input, amount: input.amount.toFixed(2), institutionId: actor.institutionId })
        .returning()
    )[0];
  }
  static async createRazorpayOrder(actor: TokenPayload, feeId: string) {
    return db.transaction(async (tx) => {
      const fee = required(
        (await tx.select().from(fees).where(owned(actor, feeId)).for('update'))[0],
        'Invoice not found',
      );
      if (fee.status === 'paid') fail(409, 'Invoice is already paid');
      const { keyId } = credentials();
      const amount = Math.round(Number(fee.amount) * 100);
      let order = fee.razorpayOrderId;
      if (!order) {
        let response: unknown;
        try {
          response = await gateway('orders', 'POST', { amount, currency: 'INR', receipt: fee.id });
        } catch (error) {
          // The gateway may have accepted the order before our process lost the response.
          const existing = z
            .object({
              items: z.array(
                z.object({
                  id: z.string(),
                  receipt: z.string().nullable(),
                  amount: z.number(),
                  currency: z.string(),
                }),
              ),
            })
            .safeParse(await gateway('orders?receipt=' + encodeURIComponent(fee.id), 'GET'));
          const match =
            existing.success &&
            existing.data.items.find(
              (item) => item.receipt === fee.id && item.amount === amount && item.currency === 'INR',
            );
          if (!match) throw error;
          response = match;
        }
        const result = z
          .object({ id: z.string().min(1), amount: z.number(), currency: z.literal('INR') })
          .safeParse(response);
        if (!result.success || result.data.amount !== amount)
          fail(502, 'Razorpay returned an inconsistent order');
        order = result.data.id;
        await tx.update(fees).set({ razorpayOrderId: order }).where(owned(actor, feeId));
      }
      return { feeId, razorpayOrderId: order, amount, currency: 'INR', keyId };
    });
  }
  static async verifyPayment(actor: TokenPayload, input: z.infer<typeof razorpayVerifySchema>) {
    return db.transaction(async (tx) => {
      const fee = required(
        (await tx.select().from(fees).where(owned(actor, input.feeId)).for('update'))[0],
        'Invoice not found',
      );
      if (
        !fee.razorpayOrderId ||
        fee.razorpayOrderId !== input.razorpayOrderId ||
        !validSignature(
          fee.razorpayOrderId,
          input.razorpayPaymentId,
          input.razorpaySignature,
          credentials().secret,
        )
      )
        fail(400, 'Payment signature or order is invalid');
      if (fee.status === 'paid' && fee.razorpayPaymentId !== input.razorpayPaymentId)
        fail(409, 'Invoice already has another payment');
      if (fee.status !== 'paid') {
        const parsed = z
          .object({
            id: z.string(),
            order_id: z.string(),
            currency: z.string(),
            amount: z.number(),
            status: z.string(),
          })
          .safeParse(await gateway('payments/' + encodeURIComponent(input.razorpayPaymentId), 'GET'));
        if (!parsed.success) fail(502, 'Razorpay returned incomplete payment details');
        const payment = parsed.data;
        if (
          payment.id !== input.razorpayPaymentId ||
          payment.order_id !== fee.razorpayOrderId ||
          payment.currency !== 'INR' ||
          payment.amount !== Math.round(Number(fee.amount) * 100)
        )
          fail(400, 'The payment details do not match the invoice');
        if (payment.status !== 'captured') fail(409, 'Awaiting payment capture. Retry verification shortly.');
        await tx
          .update(fees)
          .set({ status: 'paid', razorpayPaymentId: payment.id, paidAt: new Date() })
          .where(owned(actor, fee.id));
      }
      return { feeId: fee.id, receiptNumber: 'RCPT-' + fee.id, status: 'paid' };
    });
  }
}
