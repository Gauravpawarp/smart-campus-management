import { Hono } from 'hono';
import { FeesController } from '../controllers/fees.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const feesRoute = new Hono();

feesRoute.get('/me', authMiddleware(), FeesController.getStudentFees);
feesRoute.post('/razorpay/create-order', authMiddleware(), FeesController.createRazorpayOrder);
feesRoute.post('/razorpay/verify', authMiddleware(), FeesController.verifyPayment);
feesRoute.post('/invoice', authMiddleware(['admin']), FeesController.createFeeInvoice);
