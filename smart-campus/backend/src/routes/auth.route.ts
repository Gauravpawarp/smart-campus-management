import { Hono } from 'hono';
import { AuthController as Auth } from '../controllers/auth.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const authRoute = new Hono();
const managers = authMiddleware(['admin', 'hod']);
authRoute.get('/departments', Auth.departments);
authRoute.post('/register', Auth.register);
authRoute.post('/login', Auth.login);
authRoute.post('/refresh', Auth.refresh);
authRoute.get('/me', authMiddleware(), Auth.me);
authRoute.get('/pending-users', managers, Auth.getPendingUsers);
authRoute.post('/approve-user', managers, Auth.approveUser);
authRoute.post('/create-user', managers, Auth.createUser);
authRoute.post('/import-students', managers, Auth.bulkImportStudents);
authRoute.get('/directory', authMiddleware(['admin', 'hod', 'faculty', 'staff']), Auth.directory);
authRoute.put('/students/:id/badge', authMiddleware(['admin', 'hod'], 'attendance'), Auth.assignBadge);
