import { Hono } from 'hono';
import { FeesController } from '../controllers/fees.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
export const feesRoute = new Hono();
const student = authMiddleware(['student'], 'fees');
feesRoute.get('/me', student, FeesController.getStudentFees);
feesRoute.post('/razorpay/create-order', student, FeesController.createRazorpayOrder);
feesRoute.post('/razorpay/verify', student, FeesController.verifyPayment);
feesRoute.post('/invoice', authMiddleware(['admin'], 'fees'), FeesController.createFeeInvoice);
