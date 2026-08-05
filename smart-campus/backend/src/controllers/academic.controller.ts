import { Context } from 'hono';
import { AcademicService } from '../services/academic.service.js';
import { createCourseSchema, publishResultSchema } from '../lib/validators.js';

export class AcademicController {
  static async getCourses(c: Context) {
    const department = c.req.query('department');
    const coursesList = await AcademicService.getAllCourses(department);
    return c.json({ courses: coursesList }, 200);
  }

  static async createCourse(c: Context) {
    const body = await c.req.json();
    const validatedData = createCourseSchema.parse(body);
    const newCourse = await AcademicService.createCourse(validatedData);
    return c.json({ message: 'Course created successfully', course: newCourse }, 201);
  }

  static async getTimetable(c: Context) {
    const userPayload = c.get('user');
    const timetable = await AcademicService.getTimetable(userPayload.userId);
    return c.json({ timetable }, 200);
  }

  static async publishResult(c: Context) {
    const body = await c.req.json();
    const validatedData = publishResultSchema.parse(body);
    const result = await AcademicService.publishResult(validatedData);
    return c.json({ message: 'Exam result published successfully', result }, 201);
  }

  static async getStudentResults(c: Context) {
    const userPayload = c.get('user');
    const results = await AcademicService.getStudentResults(userPayload.userId);
    return c.json({ results }, 200);
  }
}
