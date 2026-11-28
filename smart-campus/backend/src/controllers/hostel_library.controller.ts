import type { Context } from 'hono';
import { z } from 'zod';
import { HostelLibraryService as Campus } from '../services/hostel_library.service.js';
import {
  allocateHostelRoomSchema,
  issueLibraryBookSchema,
  roomSchema,
  bookSchema,
  id,
} from '../lib/validators.js';
import { actor } from '../middleware/authMiddleware.js';
export class HostelLibraryController {
  static async rooms(c: Context) {
    return c.json({ rooms: await Campus.rooms(actor(c).institutionId) });
  }
  static async createRoom(c: Context) {
    return c.json(
      { room: await Campus.createRoom(actor(c).institutionId, roomSchema.parse(await c.req.json())) },
      201,
    );
  }
  static async allocations(c: Context) {
    return c.json({ allocations: await Campus.allocations(actor(c)) });
  }
  static async allocate(c: Context) {
    const v = allocateHostelRoomSchema.parse(await c.req.json());
    return c.json({ result: await Campus.allocateRoom(actor(c).institutionId, v.studentId, v.roomId) }, 201);
  }
  static async books(c: Context) {
    return c.json({
      books: await Campus.books(
        actor(c).institutionId,
        z.string().max(255).optional().parse(c.req.query('q')),
      ),
    });
  }
  static async createBook(c: Context) {
    return c.json(
      { book: await Campus.createBook(actor(c).institutionId, bookSchema.parse(await c.req.json())) },
      201,
    );
  }
  static async myIssues(c: Context) {
    return c.json({ issues: await Campus.issues(actor(c).institutionId, actor(c).userId) });
  }
  static async issues(c: Context) {
    return c.json({ issues: await Campus.issues(actor(c).institutionId) });
  }
  static async issue(c: Context) {
    const v = issueLibraryBookSchema.parse(await c.req.json());
    return c.json(
      { result: await Campus.issueBook(actor(c).institutionId, v.studentId, v.bookId, v.dueDate) },
      201,
    );
  }
  static async returnBook(c: Context) {
    const { issueId } = z.object({ issueId: id }).parse(await c.req.json());
    return c.json({ result: await Campus.returnBook(actor(c).institutionId, issueId) });
  }
}
