import { db } from '../db/client.js';
import { siteConfigTable, institutions } from '../db/schema.js';
import { eq } from 'drizzle-orm';

export interface LandingModule {
  id: string;
  title: string;
  desc: string;
  tag: string;
  enabled?: boolean;
}

export interface SiteConfigData {
  isConfigured: boolean;
  systemName: string;
  systemTagline: string;
  logoUrl: string;
  heroBadgeText: string;
  heroTitleMain: string;
  heroTitleHighlight: string;
  heroSubtitle: string;
  primaryColor: string;
  accentColor: string;
  fontFamily: string;
  masterPasscode: string;
  instituteCode: string;
  modules: LandingModule[];
}

export const defaultSiteConfigData: SiteConfigData = {
  isConfigured: false,
  systemName: '',
  systemTagline: '',
  logoUrl: '',
  heroBadgeText: 'INSTITUTIONAL SMART CAMPUS MANAGEMENT',
  heroTitleMain: 'Unified Academic & Operational Platform',
  heroTitleHighlight: 'For Modern Educational Institutions',
  heroSubtitle: 'A single connected platform designed to streamline student administration, faculty scheduling, real-time attendance tracking, fee management, and campus security.',
  primaryColor: '#2563eb',
  accentColor: '#1d4ed8',
  fontFamily: 'Inter',
  masterPasscode: '',
  instituteCode: '',
  modules: [
    {
      id: 'academics',
      title: 'Academics & Timetable',
      desc: 'Manage departments, courses, faculty timetables, and publish examination results.',
      tag: 'Core Academic',
      enabled: true,
    },
    {
      id: 'attendance',
      title: 'Smart Attendance',
      desc: 'RFID and biometric hardware integration with instant low-attendance risk alerts.',
      tag: 'Real-Time Sync',
      enabled: true,
    },
    {
      id: 'fees',
      title: 'Fee Ledger & Razorpay',
      desc: 'Track student balances, generate invoices, and process online Razorpay payments.',
      tag: 'Finance & Accounts',
      enabled: true,
    },
    {
      id: 'ai',
      title: 'AI Campus Assistant',
      desc: 'RAG-powered conversational assistant for institutional FAQs and syllabus queries.',
      tag: 'Smart Helpdesk',
      enabled: true,
    },
    {
      id: 'campus',
      title: 'Hostel & Library',
      desc: 'Room allocation, hostel capacity tracking, book issuance, and library search.',
      tag: 'Campus Services',
      enabled: true,
    },
    {
      id: 'security',
      title: 'Role Security & Governance',
      desc: 'Multi-role authentication for Admin, HOD, Faculty, and Student users.',
      tag: 'Zero Trust Auth',
      enabled: true,
    },
  ],
};

// In-memory fallback store
let inMemoryConfig: SiteConfigData = { ...defaultSiteConfigData };

export class SiteConfigService {
  /**
   * Fetch site configuration from backend database
   * @param includeSecrets If false, masterPasscode is stripped for public API safety
   */
  static async getSiteConfig(includeSecrets: boolean = false): Promise<SiteConfigData> {
    try {
      const result = await db.select().from(siteConfigTable).where(eq(siteConfigTable.id, 'default')).limit(1);
      if (result.length > 0) {
        const record = result[0];
        let modules: LandingModule[] = defaultSiteConfigData.modules;
        try {
          modules = JSON.parse(record.modulesJson);
        } catch (e) {
          console.warn('Failed to parse modulesJson, using default.', e);
        }

        inMemoryConfig = {
          isConfigured: record.isConfigured,
          systemName: record.systemName,
          systemTagline: record.systemTagline,
          logoUrl: record.logoUrl,
          heroBadgeText: record.heroBadgeText,
          heroTitleMain: record.heroTitleMain,
          heroTitleHighlight: record.heroTitleHighlight,
          heroSubtitle: record.heroSubtitle,
          primaryColor: record.primaryColor,
          accentColor: record.accentColor,
          fontFamily: record.fontFamily,
          masterPasscode: record.masterPasscode,
          instituteCode: record.instituteCode || '',
          modules,
        };
      }
    } catch {
      // DB offline fallback
    }

    if (!includeSecrets) {
      return {
        ...inMemoryConfig,
        masterPasscode: inMemoryConfig.masterPasscode ? '********' : '',
      };
    }

    return inMemoryConfig;
  }

  /**
   * Verify master passcode server-side without exposing the secret to the client
   */
  static async verifyMasterPasscode(inputPasscode: string): Promise<boolean> {
    if (!inputPasscode) return false;
    const config = await this.getSiteConfig(true);
    if (!config.masterPasscode) {
      return false;
    }
    return inputPasscode.trim() === config.masterPasscode.trim();
  }

  /**
   * Update and persist site configuration in backend database and sync institution tenant
   */
  static async updateSiteConfig(updatedData: Partial<SiteConfigData>): Promise<SiteConfigData> {
    const current = await this.getSiteConfig(true);
    const merged: SiteConfigData = {
      ...current,
      ...updatedData,
      isConfigured: updatedData.isConfigured !== undefined ? updatedData.isConfigured : true,
      modules: updatedData.modules ? updatedData.modules : current.modules,
    };

    inMemoryConfig = merged;

    try {
      const modulesJsonStr = JSON.stringify(merged.modules);
      await db
        .insert(siteConfigTable)
        .values({
          id: 'default',
          isConfigured: merged.isConfigured,
          systemName: merged.systemName,
          systemTagline: merged.systemTagline,
          logoUrl: merged.logoUrl,
          heroBadgeText: merged.heroBadgeText,
          heroTitleMain: merged.heroTitleMain,
          heroTitleHighlight: merged.heroTitleHighlight,
          heroSubtitle: merged.heroSubtitle,
          primaryColor: merged.primaryColor,
          accentColor: merged.accentColor,
          fontFamily: merged.fontFamily,
          masterPasscode: merged.masterPasscode,
          instituteCode: merged.instituteCode || '',
          modulesJson: modulesJsonStr,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: siteConfigTable.id,
          set: {
            isConfigured: merged.isConfigured,
            systemName: merged.systemName,
            systemTagline: merged.systemTagline,
            logoUrl: merged.logoUrl,
            heroBadgeText: merged.heroBadgeText,
            heroTitleMain: merged.heroTitleMain,
            heroTitleHighlight: merged.heroTitleHighlight,
            heroSubtitle: merged.heroSubtitle,
            primaryColor: merged.primaryColor,
            accentColor: merged.accentColor,
            fontFamily: merged.fontFamily,
            masterPasscode: merged.masterPasscode,
            instituteCode: merged.instituteCode || '',
            modulesJson: modulesJsonStr,
            updatedAt: new Date(),
          },
        });

      // Sync or create Institution tenant record
      const instituteCode = (merged.instituteCode || 'DEFAULT').toUpperCase();
      const existingInst = await db.select().from(institutions).where(eq(institutions.code, instituteCode)).limit(1);
      if (existingInst.length === 0) {
        await db.insert(institutions).values({
          name: merged.systemName || 'Default Institution',
          code: instituteCode,
          tagline: merged.systemTagline,
          logoUrl: merged.logoUrl,
          primaryColor: merged.primaryColor,
          accentColor: merged.accentColor,
          fontFamily: merged.fontFamily,
          masterPasscode: merged.masterPasscode,
          isActive: true,
        });
      } else {
        await db.update(institutions).set({
          name: merged.systemName || existingInst[0].name,
          tagline: merged.systemTagline,
          logoUrl: merged.logoUrl,
          primaryColor: merged.primaryColor,
          accentColor: merged.accentColor,
          fontFamily: merged.fontFamily,
          masterPasscode: merged.masterPasscode,
          updatedAt: new Date(),
        }).where(eq(institutions.code, instituteCode));
      }
    } catch (err) {
      console.warn('[SiteConfigService] DB sync warning:', err);
    }

    return {
      ...merged,
      masterPasscode: merged.masterPasscode ? '********' : '',
    };
  }

  /**
   * Reset site configuration to unconfigured defaults
   */
  static async resetSiteConfig(): Promise<SiteConfigData> {
    inMemoryConfig = { ...defaultSiteConfigData };
    try {
      await db.delete(siteConfigTable).where(eq(siteConfigTable.id, 'default'));
      await this.updateSiteConfig(defaultSiteConfigData);
    } catch {
      // In-memory fallback mode
    }
    return inMemoryConfig;
  }
}
