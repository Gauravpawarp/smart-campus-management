import { Hono } from 'hono';
import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const authRoute = new Hono();

authRoute.get('/departments', AuthController.departments);
authRoute.post('/register', AuthController.register);
authRoute.post('/login', AuthController.login);
authRoute.post('/refresh', AuthController.refresh);
authRoute.get('/me', authMiddleware(), AuthController.me);
