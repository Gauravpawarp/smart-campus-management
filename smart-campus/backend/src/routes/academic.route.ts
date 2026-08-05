import { Hono } from 'hono';
import { AcademicController } from '../controllers/academic.controller.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const academicRoute = new Hono();

// Course Endpoints
academicRoute.get('/courses', authMiddleware(), AcademicController.getCourses);
academicRoute.post('/courses', authMiddleware(['admin', 'faculty']), AcademicController.createCourse);

// Timetable Endpoints
academicRoute.get('/timetable', authMiddleware(), AcademicController.getTimetable);

// Exam Results Endpoints
academicRoute.post('/results', authMiddleware(['admin', 'faculty']), AcademicController.publishResult);
academicRoute.get('/results/me', authMiddleware(), AcademicController.getStudentResults);
