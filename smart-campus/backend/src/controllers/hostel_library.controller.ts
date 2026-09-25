import { Context } from 'hono';
import { HostelLibraryService } from '../services/hostel_library.service.js';
import { allocateHostelRoomSchema, issueLibraryBookSchema } from '../lib/validators.js';

export class HostelLibraryController {
  static async getRooms(c: Context) {
    const userPayload = c.get('user');
    const rooms = await HostelLibraryService.getRooms(userPayload?.institutionId);
    return c.json({ rooms }, 200);
  }

  static async allocateRoom(c: Context) {
    const userPayload = c.get('user');
    const body = await c.req.json();
    const validated = allocateHostelRoomSchema.parse(body);
    const result = await HostelLibraryService.allocateRoom(
      validated.studentId,
      validated.roomId,
      userPayload?.institutionId
    );
    return c.json({ message: 'Hostel room allocated', result }, 201);
  }

  static async getBooks(c: Context) {
    const userPayload = c.get('user');
    const books = await HostelLibraryService.getBooks(userPayload?.institutionId);
    return c.json({ books }, 200);
  }

  static async getMyIssuedBooks(c: Context) {
    const userPayload = c.get('user');
    const issues = await HostelLibraryService.getStudentBorrowedBooks(
      userPayload.userId,
      userPayload?.institutionId
    );
    return c.json({ issues }, 200);
  }

  static async issueBook(c: Context) {
    const userPayload = c.get('user');
    const body = await c.req.json();
    const validated = issueLibraryBookSchema.parse(body);
    const result = await HostelLibraryService.issueBook(
      validated.bookId,
      validated.studentId,
      validated.dueDate,
      userPayload?.institutionId
    );
    return c.json({ message: 'Book issued successfully', result }, 201);
  }
}
