import { and, eq, exists, inArray, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import {
  users,
  sections,
  courses,
  timetables,
  enrollments,
  examResults,
  institutions,
} from '../db/schema.js';
import { fail, required } from '../lib/errors.js';
import type { TokenPayload } from '../lib/jwt.js';
import {
  createCourseSchema,
  createSectionSchema,
  timetableSchema,
  publishResultSchema,
} from '../lib/validators.js';
import { letterGrade } from '../lib/policy.js';
import { SiteConfigService } from './siteConfig.service.js';

export async function requireStudent(studentId: string, institutionId: string) {
  return required(
    (
      await db
        .select({ id: users.id })
        .from(users)
        .where(
          and(
            eq(users.id, studentId),
            eq(users.institutionId, institutionId),
            eq(users.role, 'student'),
            eq(users.isApproved, true),
          ),
        )
    )[0],
    'Approved student not found',
  );
}
export function sectionScope(actor: TokenPayload) {
  const tenant = eq(sections.institutionId, actor.institutionId);
  if (actor.role === 'student')
    return and(
      tenant,
      exists(
        db
          .select({ id: enrollments.id })
          .from(enrollments)
          .where(
            and(
              eq(enrollments.sectionId, sections.id),
              eq(enrollments.institutionId, actor.institutionId),
              eq(enrollments.studentId, actor.userId),
            ),
          ),
      ),
    );
  if (actor.role === 'teacher' || actor.role === 'faculty')
    return and(tenant, eq(sections.facultyId, actor.userId));
  if (actor.role === 'hod') return and(tenant, eq(courses.department, actor.department ?? ''));
  return tenant;
}
const sectionFields = {
  id: sections.id,
  courseId: courses.id,
  courseCode: courses.code,
  courseTitle: courses.title,
  department: courses.department,
  facultyId: users.id,
  facultyName: users.fullName,
  semester: sections.semester,
  academicYear: sections.academicYear,
  startsOn: sql<string>`coalesce(${sections.startsOn},make_date(${sections.academicYear},1,1))::text`,
  endsOn: sql<string>`coalesce(${sections.endsOn},make_date(${sections.academicYear},12,31))::text`,
};
export class AcademicService {
  static listSections(actor: TokenPayload, sectionId?: string) {
    return db
      .select(sectionFields)
      .from(sections)
      .innerJoin(
        courses,
        and(eq(courses.id, sections.courseId), eq(courses.institutionId, actor.institutionId)),
      )
      .innerJoin(users, and(eq(users.id, sections.facultyId), eq(users.institutionId, actor.institutionId)))
      .where(and(sectionScope(actor), sectionId ? eq(sections.id, sectionId) : undefined))
      .orderBy(courses.code, sections.semester);
  }
  static async section(actor: TokenPayload, sectionId: string) {
    return required(
      (await this.listSections(actor, sectionId))[0],
      'Section not found or outside your assignment',
    );
  }
  static courses(actor: TokenPayload, department?: string) {
    return db
      .select()
      .from(courses)
      .where(
        and(
          eq(courses.institutionId, actor.institutionId),
          department ? eq(courses.department, department) : undefined,
        ),
      )
      .orderBy(courses.code);
  }
  static async createCourse(actor: TokenPayload, input: z.infer<typeof createCourseSchema>) {
    return (
      await db
        .insert(courses)
        .values({ ...input, institutionId: actor.institutionId })
        .returning()
    )[0];
  }
  static async createSection(actor: TokenPayload, input: z.infer<typeof createSectionSchema>) {
    required(
      (
        await db
          .select()
          .from(courses)
          .where(and(eq(courses.id, input.courseId), eq(courses.institutionId, actor.institutionId)))
      )[0],
      'Course not found',
    );
    required(
      (
        await db
          .select()
          .from(users)
          .where(
            and(
              eq(users.id, input.facultyId),
              eq(users.institutionId, actor.institutionId),
              inArray(users.role, ['faculty', 'teacher']),
              eq(users.isApproved, true),
            ),
          )
      )[0],
      'Approved instructor not found',
    );
    return (
      await db
        .insert(sections)
        .values({ ...input, institutionId: actor.institutionId })
        .returning()
    )[0];
  }
  static async enroll(actor: TokenPayload, sectionId: string, studentId: string) {
    const section = await this.section(actor, sectionId);
    await requireStudent(studentId, actor.institutionId);
    return db.transaction(async (tx) => {
      await tx
        .select({ id: institutions.id })
        .from(institutions)
        .where(eq(institutions.id, actor.institutionId))
        .for('update');
      const clash =
        await tx.execute(sql`select 1 from timetables target join timetables occupied on occupied.day_of_week=target.day_of_week
        and occupied.start_time<target.end_time and occupied.end_time>target.start_time
        join sections s on s.id=occupied.section_id join enrollments e on e.section_id=s.id
        where target.section_id=${sectionId} and s.id<>${sectionId} and coalesce(s.starts_on,make_date(s.academic_year,1,1))<=${section.endsOn}::date
        and coalesce(s.ends_on,make_date(s.academic_year,12,31))>=${section.startsOn}::date and s.institution_id=${actor.institutionId} and e.student_id=${studentId} limit 1`);
      if (clash.rows.length) fail(409, 'The student already has a class at this time');
      const inserted = await tx
        .insert(enrollments)
        .values({ sectionId, studentId, institutionId: actor.institutionId })
        .onConflictDoNothing()
        .returning();
      if (!inserted.length) fail(409, 'Student is already enrolled');
      return inserted[0];
    });
  }
  static async schedule(actor: TokenPayload, input: z.infer<typeof timetableSchema>) {
    const section = await this.section(actor, input.sectionId);
    return db.transaction(async (tx) => {
      await tx
        .select({ id: institutions.id })
        .from(institutions)
        .where(eq(institutions.id, actor.institutionId))
        .for('update');
      const clashes = await tx.execute(sql`select t.id from timetables t join sections s on s.id=t.section_id
        where t.institution_id=${actor.institutionId} and coalesce(s.starts_on,make_date(s.academic_year,1,1))<=${section.endsOn}::date
          and coalesce(s.ends_on,make_date(s.academic_year,12,31))>=${section.startsOn}::date
          and t.day_of_week=${input.dayOfWeek} and t.start_time<${input.endTime} and t.end_time>${input.startTime}
          and (lower(t.room_number)=lower(${input.roomNumber}) or s.faculty_id=${section.facultyId} or s.id=${section.id}
            or exists(select 1 from enrollments a join enrollments b on a.student_id=b.student_id
              where a.section_id=s.id and b.section_id=${section.id})) limit 1`);
      if (clashes.rows.length) fail(409, 'Timetable conflict for this room, instructor or enrolled group');
      return (
        await tx
          .insert(timetables)
          .values({ ...input, institutionId: actor.institutionId })
          .returning()
      )[0];
    });
  }
  static timetable(actor: TokenPayload) {
    return db
      .select({
        id: timetables.id,
        sectionId: sections.id,
        courseCode: courses.code,
        courseTitle: courses.title,
        facultyName: users.fullName,
        semester: sections.semester,
        academicYear: sections.academicYear,
        startsOn: sectionFields.startsOn,
        endsOn: sectionFields.endsOn,
        roomNumber: timetables.roomNumber,
        dayOfWeek: timetables.dayOfWeek,
        startTime: timetables.startTime,
        endTime: timetables.endTime,
      })
      .from(timetables)
      .innerJoin(sections, eq(timetables.sectionId, sections.id))
      .innerJoin(courses, eq(courses.id, sections.courseId))
      .innerJoin(users, eq(users.id, sections.facultyId))
      .where(and(sectionScope(actor), eq(timetables.institutionId, actor.institutionId)))
      .orderBy(timetables.dayOfWeek, timetables.startTime);
  }
  static async roster(actor: TokenPayload, sectionId: string) {
    await this.section(actor, sectionId);
    return db
      .select({ id: users.id, fullName: users.fullName, studentId: users.studentId })
      .from(enrollments)
      .innerJoin(
        users,
        and(eq(users.id, enrollments.studentId), eq(users.institutionId, actor.institutionId)),
      )
      .where(
        and(
          eq(enrollments.sectionId, sectionId),
          eq(enrollments.institutionId, actor.institutionId),
          eq(users.isApproved, true),
        ),
      )
      .orderBy(users.fullName);
  }
  static async publishResult(actor: TokenPayload, input: z.infer<typeof publishResultSchema>) {
    const options = await this.listSections(actor, input.sectionId);
    const matches = options.filter((s) => !input.courseId || s.courseId === input.courseId);
    if (matches.length !== 1) fail(400, 'Select one of your assigned sections');
    const section = matches[0];
    required(
      (
        await db
          .select()
          .from(enrollments)
          .where(
            and(
              eq(enrollments.sectionId, section.id),
              eq(enrollments.studentId, input.studentId),
              eq(enrollments.institutionId, actor.institutionId),
            ),
          )
      )[0],
      'Student is not enrolled in this section',
    );
    const { academicPolicy } = await SiteConfigService.getSiteConfig(actor.institutionId);
    const marks = {
      score: input.score.toFixed(2),
      grade: letterGrade(input.score, academicPolicy),
      remarks: input.remarks ?? null,
    };
    return (
      await db
        .insert(examResults)
        .values({
          ...marks,
          studentId: input.studentId,
          examName: input.examName,
          institutionId: actor.institutionId,
          courseId: section.courseId,
          sectionId: section.id,
        })
        .onConflictDoUpdate({
          target: [examResults.studentId, examResults.sectionId, examResults.examName],
          set: marks,
        })
        .returning()
    )[0];
  }
  static transcript(actor: TokenPayload) {
    return db
      .select({
        id: examResults.id,
        courseCode: courses.code,
        courseTitle: courses.title,
        credits: courses.credits,
        examName: examResults.examName,
        score: examResults.score,
        grade: examResults.grade,
        remarks: examResults.remarks,
        semester: sections.semester,
      })
      .from(examResults)
      .innerJoin(
        courses,
        and(eq(courses.id, examResults.courseId), eq(courses.institutionId, actor.institutionId)),
      )
      .leftJoin(sections, eq(sections.id, examResults.sectionId))
      .where(and(eq(examResults.studentId, actor.userId), eq(examResults.institutionId, actor.institutionId)))
      .orderBy(courses.code, examResults.examName);
  }
}
