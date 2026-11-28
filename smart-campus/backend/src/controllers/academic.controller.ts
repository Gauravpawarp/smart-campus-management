import type { Context } from 'hono';
import { z } from 'zod';
import { AcademicService as Academic } from '../services/academic.service.js';
import {
  createCourseSchema,
  createSectionSchema,
  enrollSchema,
  timetableSchema,
  publishResultSchema,
  id,
} from '../lib/validators.js';
import { actor } from '../middleware/authMiddleware.js';
export class AcademicController {
  static async courses(c: Context) {
    const department = z.string().trim().max(100).optional().parse(c.req.query('department'));
    return c.json({ courses: await Academic.courses(actor(c), department) });
  }
  static async createCourse(c: Context) {
    return c.json(
      { course: await Academic.createCourse(actor(c), createCourseSchema.parse(await c.req.json())) },
      201,
    );
  }
  static async sections(c: Context) {
    return c.json({ sections: await Academic.listSections(actor(c)) });
  }
  static async createSection(c: Context) {
    return c.json(
      { section: await Academic.createSection(actor(c), createSectionSchema.parse(await c.req.json())) },
      201,
    );
  }
  static async enroll(c: Context) {
    const data = enrollSchema.parse(await c.req.json());
    return c.json({ enrollment: await Academic.enroll(actor(c), data.sectionId, data.studentId) }, 201);
  }
  static async schedule(c: Context) {
    return c.json(
      { slot: await Academic.schedule(actor(c), timetableSchema.parse(await c.req.json())) },
      201,
    );
  }
  static async timetable(c: Context) {
    return c.json({ timetable: await Academic.timetable(actor(c)) });
  }
  static async roster(c: Context) {
    return c.json({ students: await Academic.roster(actor(c), id.parse(c.req.param('id'))) });
  }
  static async publish(c: Context) {
    return c.json(
      { result: await Academic.publishResult(actor(c), publishResultSchema.parse(await c.req.json())) },
      201,
    );
  }
  static async results(c: Context) {
    return c.json({ results: await Academic.transcript(actor(c)) });
  }
}
