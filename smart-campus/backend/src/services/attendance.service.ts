import { createHmac } from 'node:crypto';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { attendance, courses, enrollments, sections, timetables, users } from '../db/schema.js';
import { AcademicService } from './academic.service.js';
import { SiteConfigService, lookupInstitution, secureMatch } from './siteConfig.service.js';
import { fail, required } from '../lib/errors.js';
import type { TokenPayload } from '../lib/jwt.js';
import { localSession, type AcademicPolicy } from '../lib/policy.js';
import { recordAttendanceSchema, rfidWebhookSchema } from '../lib/validators.js';

export function attendanceCounts(policy: AcademicPolicy) {
  return {
    present: sql`count(a.id) filter (where a.status='present' or (a.status='late' and ${policy.lateCountsAsPresent}::boolean))::int`,
    total: sql`count(a.id) filter (where a.status<>'excused' or not ${policy.excludeExcused}::boolean)::int`,
  };
}
export function attendanceSummary(presentCount: number, total: number) {
  return {
    total,
    presentCount,
    percentage: total ? ((100 * presentCount) / total).toFixed(1) + '%' : null,
    lowAttendance: total > 0 && 100 * presentCount < 75 * total,
  };
}
const readersSchema = z.record(
  z.object({
    instituteCode: z.string().min(1),
    secret: z.string().min(16),
    roomNumber: z.string().optional(),
  }),
);
export class AttendanceService {
  static async record(actor: TokenPayload, input: z.infer<typeof recordAttendanceSchema>) {
    const section = await AcademicService.section(actor, input.sectionId);
    if (input.date < section.startsOn || input.date > section.endsOn)
      fail(400, 'Choose a class date within the section term');
    const day = new Date(input.date + 'T12:00:00Z').toLocaleDateString('en-US', {
      weekday: 'long',
      timeZone: 'UTC',
    });
    const slots = await db
      .select()
      .from(timetables)
      .where(
        and(
          eq(timetables.sectionId, section.id),
          eq(timetables.institutionId, actor.institutionId),
          eq(timetables.dayOfWeek, day),
          input.timetableId ? eq(timetables.id, input.timetableId) : undefined,
        ),
      );
    if (slots.length !== 1) fail(400, 'Select a scheduled session on this date');
    const roster = new Set((await AcademicService.roster(actor, section.id)).map((s) => s.id));
    if (!input.records.every((r) => roster.has(r.studentId)))
      fail(400, 'Roll-call contains a student outside the section');
    const rows = input.records.map((r) => ({
      ...r,
      institutionId: actor.institutionId,
      sectionId: section.id,
      timetableId: slots[0].id,
      recordedBy: actor.userId,
      date: input.date,
    }));
    return db
      .insert(attendance)
      .values(rows)
      .onConflictDoUpdate({
        target: [attendance.studentId, attendance.timetableId, attendance.date],
        set: { status: sql`excluded.status`, recordedBy: actor.userId },
      })
      .returning();
  }
  static async session(actor: TokenPayload, sectionId: string, slotId: string, date: string) {
    await AcademicService.section(actor, sectionId);
    return db
      .select({ studentId: attendance.studentId, status: attendance.status })
      .from(attendance)
      .where(
        and(
          eq(attendance.institutionId, actor.institutionId),
          eq(attendance.sectionId, sectionId),
          eq(attendance.timetableId, slotId),
          eq(attendance.date, date),
        ),
      );
  }
  static async scan(raw: string, readerId?: string, signature?: string) {
    let readers: z.infer<typeof readersSchema>;
    try {
      readers = readersSchema.parse(JSON.parse(process.env.RFID_READERS_JSON || '{}'));
    } catch {
      fail(503, 'RFID reader configuration is invalid');
    }
    const reader = readerId && Object.hasOwn(readers, readerId) ? readers[readerId] : undefined;
    if (
      !reader ||
      !signature ||
      !secureMatch(createHmac('sha256', reader.secret).update(raw).digest('hex'), signature)
    )
      fail(401, 'Reader authentication failed');
    const scan = rfidWebhookSchema.parse(JSON.parse(raw));
    const instant = new Date(scan.timestamp);
    if (Math.abs(Date.now() - instant.getTime()) > 300000)
      fail(400, 'Scan timestamp is outside the five-minute acceptance window');
    const campus = required(await lookupInstitution(reader.instituteCode), 'Reader institution not found');
    await SiteConfigService.requireModule(campus.id, 'attendance');
    const { academicPolicy } = await SiteConfigService.getSiteConfig(campus.id);
    const clock = localSession(instant, academicPolicy.timeZone);
    const students = await db
      .select({ id: users.id })
      .from(users)
      .where(
        and(
          eq(users.institutionId, campus.id),
          eq(users.role, 'student'),
          eq(users.isApproved, true),
          sql`coalesce(${users.rfidCardId},${users.studentId})=${scan.studentCardId}`,
        ),
      )
      .limit(2);
    if (students.length !== 1) fail(404, 'Badge does not identify an enrolled student');
    const studentId = students[0].id;
    const matches = await db
      .select({ sectionId: timetables.sectionId, id: timetables.id })
      .from(timetables)
      .innerJoin(
        enrollments,
        and(
          eq(enrollments.sectionId, timetables.sectionId),
          eq(enrollments.institutionId, campus.id),
          eq(enrollments.studentId, studentId),
        ),
      )
      .innerJoin(sections, eq(sections.id, timetables.sectionId))
      .where(
        and(
          eq(timetables.institutionId, campus.id),
          eq(timetables.dayOfWeek, clock.day),
          sql`${clock.date}::date between coalesce(${sections.startsOn},make_date(${sections.academicYear},1,1)) and coalesce(${sections.endsOn},make_date(${sections.academicYear},12,31))`,
          sql`${timetables.startTime}<=${clock.time} and ${timetables.endTime}>${clock.time}`,
          reader.roomNumber ? eq(timetables.roomNumber, reader.roomNumber) : undefined,
          scan.sectionId ? eq(timetables.sectionId, scan.sectionId) : undefined,
        ),
      );
    if (matches.length !== 1) fail(409, 'No unique active class for this badge and reader');
    const slot = matches[0];
    const [inserted] = await db
      .insert(attendance)
      .values({
        institutionId: campus.id,
        sectionId: slot.sectionId,
        timetableId: slot.id,
        studentId,
        date: clock.date,
        status: 'present',
      })
      .onConflictDoNothing()
      .returning();
    const record =
      inserted ??
      (
        await db
          .select()
          .from(attendance)
          .where(
            and(
              eq(attendance.studentId, studentId),
              eq(attendance.timetableId, slot.id),
              eq(attendance.date, clock.date),
            ),
          )
      )[0];
    return {
      mode: 'RFID_WEBHOOK_EVENT',
      recordId: record.id,
      status: record.status,
      date: record.date,
      sectionId: record.sectionId,
      duplicate: !inserted,
    };
  }
  static async student(actor: TokenPayload) {
    const { academicPolicy } = await SiteConfigService.getSiteConfig(actor.institutionId);
    const counts = attendanceCounts(academicPolicy);
    const groups = await db.execute<{
      courseCode: string;
      courseTitle: string;
      present: number;
      total: number;
    }>(sql`
      select c.code as "courseCode",c.title as "courseTitle",${counts.present} as present,${counts.total} as total
      from attendance a join sections s on s.id=a.section_id join courses c on c.id=s.course_id
      where a.institution_id=${actor.institutionId} and a.student_id=${actor.userId} group by c.id order by c.code`);
    const records = await db
      .select({
        id: attendance.id,
        date: attendance.date,
        status: attendance.status,
        courseCode: courses.code,
      })
      .from(attendance)
      .innerJoin(sections, eq(sections.id, attendance.sectionId))
      .innerJoin(courses, eq(courses.id, sections.courseId))
      .where(and(eq(attendance.institutionId, actor.institutionId), eq(attendance.studentId, actor.userId)))
      .orderBy(sql`${attendance.date} desc`);
    const perCourse = groups.rows.map((g) => ({
      courseCode: g.courseCode,
      courseTitle: g.courseTitle,
      ...attendanceSummary(g.present, g.total),
    }));
    return {
      records,
      perCourse,
      summary: attendanceSummary(
        perCourse.reduce((n, c) => n + c.presentCount, 0),
        perCourse.reduce((n, c) => n + c.total, 0),
      ),
    };
  }
}
