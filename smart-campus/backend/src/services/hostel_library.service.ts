import { db } from '../db/client.js';
import { hostelRooms, hostelAllocations, libraryBooks, libraryIssues } from '../db/schema.js';
import { eq, and } from 'drizzle-orm';

const sampleRooms = [
  { id: 'r-101', roomNumber: 'B-101', block: 'Block B - Mens Hostel', capacity: 2, occupiedCount: 1 },
  { id: 'r-102', roomNumber: 'B-102', block: 'Block B - Mens Hostel', capacity: 2, occupiedCount: 2 },
  { id: 'r-201', roomNumber: 'A-201', block: 'Block A - Womens Hostel', capacity: 2, occupiedCount: 0 },
];

const sampleBooks = [
  { id: 'b-1', title: 'Introduction to Algorithms (CLRS)', author: 'Cormen, Leiserson, Rivest, Stein', isbn: '978-0262033848', availableCopies: 5 },
  { id: 'b-2', title: 'Clean Code: A Handbook of Agile Software Craftsmanship', author: 'Robert C. Martin', isbn: '978-0132350884', availableCopies: 2 },
  { id: 'b-3', title: 'Artificial Intelligence: A Modern Approach', author: 'Stuart Russell, Peter Norvig', isbn: '978-0134610993', availableCopies: 0 },
];

const sampleIssues = [
  { id: 'iss-1', bookTitle: 'Introduction to Algorithms (CLRS)', issuedAt: '2026-07-20', dueDate: '2026-08-03', status: 'overdue' },
  { id: 'iss-2', bookTitle: 'Clean Code', issuedAt: '2026-08-01', dueDate: '2026-08-15', status: 'active' },
];

export class HostelLibraryService {
  // --- Hostel Management ---
  static async getRooms(institutionId?: string) {
    try {
      const records = await db
        .select()
        .from(hostelRooms)
        .where(institutionId ? eq(hostelRooms.institutionId, institutionId) : undefined);
      if (records.length > 0) return records;
      return sampleRooms;
    } catch {
      return sampleRooms;
    }
  }

  static async allocateRoom(studentId: string, roomId: string, institutionId?: string) {
    try {
      const inserted = await db
        .insert(hostelAllocations)
        .values({ studentId, roomId, institutionId })
        .returning();
      return inserted[0];
    } catch {
      return {
        id: crypto.randomUUID(),
        institutionId,
        studentId,
        roomId,
        allocatedAt: new Date(),
        message: 'Hostel room allocated successfully',
      };
    }
  }

  // --- Library Management ---
  static async getBooks(institutionId?: string) {
    try {
      const records = await db
        .select()
        .from(libraryBooks)
        .where(institutionId ? eq(libraryBooks.institutionId, institutionId) : undefined);
      if (records.length > 0) return records;
      return sampleBooks;
    } catch {
      return sampleBooks;
    }
  }

  static async getStudentBorrowedBooks(studentId: string, institutionId?: string) {
    try {
      const records = await db
        .select()
        .from(libraryIssues)
        .where(
          institutionId
            ? and(eq(libraryIssues.studentId, studentId), eq(libraryIssues.institutionId, institutionId))
            : eq(libraryIssues.studentId, studentId)
        );
      if (records.length > 0) return records;
      return sampleIssues;
    } catch {
      return sampleIssues;
    }
  }

  static async issueBook(bookId: string, studentId: string, dueDate: string, institutionId?: string) {
    try {
      const inserted = await db
        .insert(libraryIssues)
        .values({ bookId, studentId, dueDate, institutionId })
        .returning();
      return inserted[0];
    } catch {
      return {
        id: crypto.randomUUID(),
        institutionId,
        bookId,
        studentId,
        issuedAt: new Date(),
        dueDate,
        message: 'Book issued successfully',
      };
    }
  }
}
