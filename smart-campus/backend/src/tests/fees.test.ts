import { expect, it } from 'vitest';
import { createHmac, randomUUID } from 'node:crypto';
import { validSignature } from '../services/fees.service.js';
import { createFeeInvoiceSchema, razorpayVerifySchema } from '../lib/validators.js';
it('binds a signature to the stored order and payment', () => {
  const signature = createHmac('sha256', 'example').update('order_A|pay_A').digest('hex');
  expect(validSignature('order_A', 'pay_A', signature, 'example')).toBe(true);
  expect(validSignature('order_B', 'pay_A', signature, 'example')).toBe(false);
  expect(validSignature('order_A', 'pay_B', signature, 'example')).toBe(false);
});
it('requires a signature and positive amounts in whole paise', () => {
  const fee = { studentId: randomUUID(), title: 'Tuition', dueDate: '2026-12-01' };
  for (const amount of [0, -1, 0.001])
    expect(createFeeInvoiceSchema.safeParse({ ...fee, amount }).success).toBe(false);
  expect(createFeeInvoiceSchema.safeParse({ ...fee, amount: 87.65 }).success).toBe(true);
  expect(
    razorpayVerifySchema.safeParse({
      feeId: randomUUID(),
      razorpayOrderId: 'order_1',
      razorpayPaymentId: 'pay_1',
    }).success,
  ).toBe(false);
});
