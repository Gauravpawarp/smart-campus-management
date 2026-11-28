import { z } from 'zod';

export const policySchema = z.object({
  timeZone: z
    .string()
    .max(80)
    .refine((zone) => {
      try {
        new Intl.DateTimeFormat('en', { timeZone: zone });
        return true;
      } catch {
        return false;
      }
    }, 'Choose a valid IANA time zone'),
  passMark: z.number().min(0).max(100),
  lateCountsAsPresent: z.boolean(),
  excludeExcused: z.boolean(),
  gradeBands: z
    .array(z.object({ min: z.number().min(0).max(100), grade: z.string().trim().min(1).max(5) }))
    .min(1)
    .max(20)
    .refine(
      (bands) => bands.some((b) => b.min === 0) && new Set(bands.map((b) => b.min)).size === bands.length,
      'Grade bands must have unique cutoffs and include zero',
    ),
});
export type AcademicPolicy = z.infer<typeof policySchema>;
export const defaultPolicy: AcademicPolicy = {
  timeZone: 'Asia/Kolkata',
  passMark: 40,
  lateCountsAsPresent: true,
  excludeExcused: true,
  gradeBands: [
    { min: 90, grade: 'A+' },
    { min: 80, grade: 'A' },
    { min: 70, grade: 'B' },
    { min: 60, grade: 'C' },
    { min: 50, grade: 'D' },
    { min: 40, grade: 'E' },
    { min: 0, grade: 'F' },
  ],
};
export function letterGrade(score: number, policy: AcademicPolicy) {
  return [...policy.gradeBands].sort((a, b) => b.min - a.min).find((b) => score >= b.min)!.grade;
}

export function localSession(instant: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'long',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);
  const values = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return {
    date: [values.year, values.month, values.day].join('-'),
    day: values.weekday,
    time: values.hour + ':' + values.minute,
  };
}
