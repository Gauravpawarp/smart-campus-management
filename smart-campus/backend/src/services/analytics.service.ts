import { sql } from 'drizzle-orm';
import { db } from '../db/client.js';
import type { TokenPayload } from '../lib/jwt.js';
import { attendanceCounts, attendanceSummary } from './attendance.service.js';
import { SiteConfigService } from './siteConfig.service.js';

function visibleSections(actor: TokenPayload) {
  const roleScope =
    actor.role === 'hod'
      ? sql`and c.department=${actor.department ?? ''}`
      : actor.role === 'faculty' || actor.role === 'teacher'
        ? sql`and s.faculty_id=${actor.userId}`
        : sql``;
  return sql`select s.id,c.code,c.title,s.semester,s.academic_year from sections s join courses c on c.id=s.course_id
    where s.institution_id=${actor.institutionId} and c.institution_id=${actor.institutionId} ${roleScope}`;
}
export class AnalyticsService {
  static async getAttendanceTrends(actor: TokenPayload) {
    const policy = (await SiteConfigService.getSiteConfig(actor.institutionId)).academicPolicy;
    const counts = attendanceCounts(policy);
    const results = await db.execute<{
      sectionId: string;
      course: string;
      semester: string;
      month: string;
      present: number;
      total: number;
    }>(sql`
      with visible as (${visibleSections(actor)})
      select v.id as "sectionId",v.code as course,v.semester,to_char(a.date,'YYYY-MM') as month,
        ${counts.present} as present,${counts.total} as total from visible v join attendance a on a.section_id=v.id
      where a.institution_id=${actor.institutionId} group by v.id,v.code,v.semester,to_char(a.date,'YYYY-MM') order by month,v.code`);
    return { sectionTrends: results.rows.map((r) => ({ ...r, ...attendanceSummary(r.present, r.total) })) };
  }
  static async getFeeCollectionReport(actor: TokenPayload) {
    const result = await db.execute<{
      totalInvoiced: string;
      totalCollected: string;
      totalPending: string;
      totalOutstanding: string;
      overdueAmount: string;
      paidCount: number;
      pendingCount: number;
      overdueCount: number;
    }>(sql`
      select coalesce(sum(amount),0) as "totalInvoiced", coalesce(sum(amount) filter(where status='paid'),0) as "totalCollected",
        coalesce(sum(amount) filter(where status='pending'),0) as "totalPending",
        coalesce(sum(amount) filter(where status<>'paid'),0) as "totalOutstanding",
        coalesce(sum(amount) filter(where status<>'paid' and (status='overdue' or due_date<current_date)),0) as "overdueAmount",
        count(*) filter(where status='paid')::int as "paidCount",count(*) filter(where status='pending')::int as "pendingCount",
        count(*) filter(where status<>'paid' and (status='overdue' or due_date<current_date))::int as "overdueCount"
      from fees where institution_id=${actor.institutionId}`);
    return result.rows[0];
  }
  static async getDropoutRiskSignals(actor: TokenPayload) {
    const { academicPolicy } = await SiteConfigService.getSiteConfig(actor.institutionId);
    const counts = attendanceCounts(academicPolicy);
    const legacy = actor.role === 'admin' ? sql`or r.section_id is null` : sql``;
    const department = actor.role === 'hod' ? sql`and u.department=${actor.department ?? ''}` : sql``;
    const results = await db.execute<{
      id: string;
      name: string;
      studentId: string | null;
      department: string | null;
      present: number;
      total: number;
      meanScore: string | null;
    }>(sql`
      with visible as (${visibleSections(actor)}),
      roll as (select a.student_id,${counts.present} as present,${counts.total} as total from attendance a join visible v on v.id=a.section_id
        where a.institution_id=${actor.institutionId} group by a.student_id),
      marks as (select r.student_id,avg(r.score) as mean from exam_results r where r.institution_id=${actor.institutionId}
        and (r.section_id in(select id from visible) ${legacy}) group by r.student_id)
      select u.id,u.full_name as name,u.student_id as "studentId",u.department,coalesce(roll.present,0) as present,
        coalesce(roll.total,0) as total,marks.mean as "meanScore" from users u left join roll on roll.student_id=u.id left join marks on marks.student_id=u.id
      where u.institution_id=${actor.institutionId} and u.role='student' and u.is_approved ${department}
        and ((roll.total>0 and roll.present*100<roll.total*75) or marks.mean<${academicPolicy.passMark}) order by u.full_name`);
    const flaggedStudents = results.rows.map((r) => {
      const summary = attendanceSummary(r.present, r.total);
      const reasons: string[] = [];
      if (summary.lowAttendance) reasons.push('Attendance below 75%');
      if (r.meanScore !== null && Number(r.meanScore) < academicPolicy.passMark)
        reasons.push('Mean exam score below ' + academicPolicy.passMark + '%');
      return {
        id: r.id,
        name: r.name,
        studentId: r.studentId,
        department: r.department,
        attendanceRate: summary.percentage,
        meanScore: r.meanScore === null ? null : Number(Number(r.meanScore).toFixed(2)),
        reasons,
        primaryFactor: reasons.join(' and '),
      };
    });
    return {
      attendanceThreshold: 75,
      passMark: academicPolicy.passMark,
      flaggedCount: flaggedStudents.length,
      flaggedStudents,
    };
  }
}
