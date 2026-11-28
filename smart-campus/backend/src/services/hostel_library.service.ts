import { and, eq, ilike, isNull, lt, gt, or, sql, desc } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { hostelRooms, hostelAllocations, libraryBooks, libraryIssues, users } from '../db/schema.js';
import { requireStudent } from './academic.service.js';
import { fail, required } from '../lib/errors.js';
import type { TokenPayload } from '../lib/jwt.js';
import type { roomSchema, bookSchema } from '../lib/validators.js';

export class HostelLibraryService {
  static rooms(tenant: string) {
    return db
      .select()
      .from(hostelRooms)
      .where(eq(hostelRooms.institutionId, tenant))
      .orderBy(hostelRooms.block, hostelRooms.roomNumber);
  }
  static async createRoom(tenant: string, input: z.infer<typeof roomSchema>) {
    return (
      await db
        .insert(hostelRooms)
        .values({ ...input, institutionId: tenant })
        .returning()
    )[0];
  }
  static allocations(actor: TokenPayload) {
    return db
      .select({
        id: hostelAllocations.id,
        student: users.fullName,
        roomNumber: hostelRooms.roomNumber,
        block: hostelRooms.block,
        allocatedAt: hostelAllocations.allocatedAt,
      })
      .from(hostelAllocations)
      .innerJoin(hostelRooms, eq(hostelRooms.id, hostelAllocations.roomId))
      .innerJoin(users, eq(users.id, hostelAllocations.studentId))
      .where(
        and(
          eq(hostelAllocations.institutionId, actor.institutionId),
          actor.role === 'student' ? eq(hostelAllocations.studentId, actor.userId) : undefined,
        ),
      );
  }
  static async allocateRoom(tenant: string, studentId: string, roomId: string) {
    await requireStudent(studentId, tenant);
    return db.transaction(async (tx) => {
      const updated = await tx
        .update(hostelRooms)
        .set({ occupiedCount: sql`${hostelRooms.occupiedCount}+1` })
        .where(
          and(
            eq(hostelRooms.institutionId, tenant),
            eq(hostelRooms.id, roomId),
            lt(hostelRooms.occupiedCount, hostelRooms.capacity),
          ),
        )
        .returning({ id: hostelRooms.id });
      if (!updated.length) fail(409, 'Room is unavailable or full');
      return (
        await tx.insert(hostelAllocations).values({ institutionId: tenant, roomId, studentId }).returning()
      )[0];
    });
  }
  static books(tenant: string, search = '') {
    const query = '%' + search + '%';
    return db
      .select()
      .from(libraryBooks)
      .where(
        and(
          eq(libraryBooks.institutionId, tenant),
          search
            ? or(
                ilike(libraryBooks.title, query),
                ilike(libraryBooks.author, query),
                ilike(libraryBooks.isbn, query),
              )
            : undefined,
        ),
      )
      .orderBy(libraryBooks.title);
  }
  static async createBook(tenant: string, input: z.infer<typeof bookSchema>) {
    return (
      await db
        .insert(libraryBooks)
        .values({ ...input, institutionId: tenant, availableCopies: input.totalCopies })
        .returning()
    )[0];
  }
  static issues(tenant: string, studentId?: string) {
    return db
      .select({
        id: libraryIssues.id,
        bookTitle: libraryBooks.title,
        borrower: users.fullName,
        issuedAt: libraryIssues.issuedAt,
        dueDate: libraryIssues.dueDate,
        returnedAt: libraryIssues.returnedAt,
      })
      .from(libraryIssues)
      .innerJoin(libraryBooks, eq(libraryBooks.id, libraryIssues.bookId))
      .innerJoin(users, eq(users.id, libraryIssues.studentId))
      .where(
        and(
          eq(libraryIssues.institutionId, tenant),
          studentId ? eq(libraryIssues.studentId, studentId) : undefined,
        ),
      )
      .orderBy(desc(libraryIssues.issuedAt));
  }
  static async issueBook(tenant: string, studentId: string, bookId: string, dueDate: string) {
    await requireStudent(studentId, tenant);
    return db.transaction(async (tx) => {
      const stock = await tx
        .update(libraryBooks)
        .set({ availableCopies: sql`${libraryBooks.availableCopies}-1` })
        .where(
          and(
            eq(libraryBooks.id, bookId),
            eq(libraryBooks.institutionId, tenant),
            gt(libraryBooks.availableCopies, 0),
          ),
        )
        .returning({ id: libraryBooks.id });
      if (!stock.length) fail(409, 'No copy is available');
      const [prior] = await tx
        .select({ id: libraryIssues.id })
        .from(libraryIssues)
        .where(
          and(
            eq(libraryIssues.bookId, bookId),
            eq(libraryIssues.studentId, studentId),
            isNull(libraryIssues.returnedAt),
          ),
        );
      if (prior) fail(409, 'This student already holds a copy');
      return (
        await tx
          .insert(libraryIssues)
          .values({ institutionId: tenant, studentId, bookId, dueDate })
          .returning()
      )[0];
    });
  }
  static async returnBook(tenant: string, issueId: string) {
    return db.transaction(async (tx) => {
      const scope = and(eq(libraryIssues.id, issueId), eq(libraryIssues.institutionId, tenant));
      const [loan] = await tx
        .update(libraryIssues)
        .set({ returnedAt: new Date() })
        .where(and(scope, isNull(libraryIssues.returnedAt)))
        .returning();
      if (!loan) return required((await tx.select().from(libraryIssues).where(scope))[0], 'Loan not found');
      await tx
        .update(libraryBooks)
        .set({ availableCopies: sql`${libraryBooks.availableCopies}+1` })
        .where(and(eq(libraryBooks.id, loan.bookId), eq(libraryBooks.institutionId, tenant)));
      return loan;
    });
  }
}
