import { Hono } from 'hono';
import { AuthController } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const authRoute = new Hono();

authRoute.get('/departments', AuthController.departments);
authRoute.post('/register', AuthController.register);
authRoute.post('/login', AuthController.login);
authRoute.post('/refresh', AuthController.refresh);
authRoute.get('/me', authMiddleware(), AuthController.me);
authRoute.get('/pending-users', authMiddleware(['admin', 'hod']), AuthController.getPendingUsers);
authRoute.post('/approve-user', authMiddleware(['admin', 'hod']), AuthController.approveUser);
authRoute.post('/create-user', authMiddleware(['admin', 'hod']), AuthController.createUser);
authRoute.post('/import-students', authMiddleware(['admin', 'hod']), AuthController.bulkImportStudents);
