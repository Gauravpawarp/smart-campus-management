import { defaultPolicy } from './policy.js';

export interface LandingModule {
  id: string;
  title: string;
  desc: string;
  tag: string;
  enabled: boolean;
}
const modules: LandingModule[] = [
  ['academics', 'Academics', 'Courses, enrolments, timetables and transcripts.'],
  ['attendance', 'Attendance', 'Section roll-call, badge scans and attendance records.'],
  ['fees', 'Fees', 'Invoices, online payments and receipts.'],
  ['hostel', 'Hostel', 'Rooms and student allocations.'],
  ['library', 'Library', 'Catalogue, loans and returns.'],
  ['ai', 'Campus assistant', 'Answers from indexed campus documents.'],
  ['analytics', 'Analytics', 'Attendance trends, fee collection and academic risk.'],
].map(([id, title, desc]) => ({ id, title, desc, tag: '', enabled: true }));
export const defaultSiteConfig = {
  isConfigured: false,
  systemName: 'Smart Campus',
  systemTagline: '',
  logoUrl: '',
  instituteCode: '',
  heroBadgeText: '',
  heroTitleMain: 'Your campus portal',
  heroTitleHighlight: '',
  heroSubtitle: 'Sign in to view your campus records and services.',
  primaryColor: '#2563eb',
  accentColor: '#1d4ed8',
  fontFamily: 'Inter',
  academicPolicy: defaultPolicy,
  modules,
};
export type SiteConfig = typeof defaultSiteConfig;
export function migratedModules(saved: LandingModule[]): LandingModule[] {
  const legacy = saved.find((m) => m.id === 'campus');
  const known = saved.filter((m) => m.id !== 'campus' && m.id !== 'security');
  const legacyModules = legacy || saved.some((m) => m.id === 'security');
  for (const module of modules.filter(
    (m) => (legacyModules && ['hostel', 'library', 'analytics'].includes(m.id)) || m.id === 'ai',
  )) {
    if (!known.some((m) => m.id === module.id))
      known.push({
        ...module,
        enabled:
          module.id === 'analytics' ||
          module.id === 'ai' ||
          Boolean(legacy && legacy.enabled !== false),
      });
  }
  return known;
}
