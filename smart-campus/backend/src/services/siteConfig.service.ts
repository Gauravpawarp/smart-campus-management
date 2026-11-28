import { timingSafeEqual, createHash } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/client.js';
import { institutions, siteConfigTable, users } from '../db/schema.js';
import { defaultSiteConfig, migratedModules, type SiteConfig } from '../lib/branding.js';
import { brandingSchema, moduleSchema, setupSchema } from '../lib/validators.js';
import { hashPassword, comparePassword } from '../lib/password.js';
import { fail, required } from '../lib/errors.js';
import { defaultPolicy } from '../lib/policy.js';

export function secureMatch(a: string, b: string) {
  const digest = (v: string) => createHash('sha256').update(v).digest();
  return timingSafeEqual(digest(a), digest(b));
}

export async function lookupInstitution(code: string) {
  const [campus] = await db
    .select()
    .from(institutions)
    .where(and(eq(institutions.code, code.toUpperCase()), eq(institutions.isActive, true)));
  return campus;
}

export class SiteConfigService {
  static async getSiteConfig(institutionId: string): Promise<SiteConfig> {
    const [record] = await db
      .select()
      .from(siteConfigTable)
      .where(eq(siteConfigTable.institutionId, institutionId));
    if (!record) {
      const [campus] = await db.select().from(institutions).where(eq(institutions.id, institutionId));
      return {
        ...defaultSiteConfig,
        systemName: campus?.name || defaultSiteConfig.systemName,
        instituteCode: campus?.code || '',
      };
    }
    return {
      instituteCode: record.instituteCode,
      isConfigured: record.isConfigured,
      systemName: record.systemName,
      systemTagline: record.systemTagline,
      logoUrl: record.logoUrl,
      heroTitleMain: record.heroTitleMain,
      heroTitleHighlight: record.heroTitleHighlight,
      heroBadgeText: record.heroBadgeText,
      heroSubtitle: record.heroSubtitle,
      primaryColor: record.primaryColor,
      accentColor: record.accentColor,
      fontFamily: record.fontFamily,
      academicPolicy: record.academicPolicy ?? defaultPolicy,
      modules: migratedModules(z.array(moduleSchema).parse(JSON.parse(record.modulesJson))),
    };
  }

  static async requireModule(institutionId: string, module: string) {
    const [row] = await db
      .select({ modules: siteConfigTable.modulesJson })
      .from(siteConfigTable)
      .where(eq(siteConfigTable.institutionId, institutionId));
    const modules = row
      ? migratedModules(z.array(moduleSchema).parse(JSON.parse(row.modules)))
      : defaultSiteConfig.modules;
    if (!modules.some((m) => m.id === module && m.enabled)) fail(403, 'This campus has disabled this module');
  }

  static async setup(input: z.infer<typeof setupSchema>) {
    const secret = process.env.CAMPUS_SETUP_KEY;
    if (!secret) fail(503, 'Set CAMPUS_SETUP_KEY on the server before creating an institution');
    if (!secureMatch(secret, input.setupKey)) fail(403, 'Invalid institution setup key');
    const { instituteCode, masterPasscode, setupKey, admin, modules, ...branding } = input;
    const [passcodeHash, passwordHash] = await Promise.all([
      hashPassword(masterPasscode),
      hashPassword(admin.password),
    ]);
    return db.transaction(async (tx) => {
      const [inserted] = await tx
        .insert(institutions)
        .values({ code: instituteCode, name: input.systemName })
        .onConflictDoNothing()
        .returning();
      const campus =
        inserted ??
        (await tx.select().from(institutions).where(eq(institutions.code, instituteCode)).for('update'))[0];
      if (!inserted) {
        const [admin] = await tx
          .select({ id: users.id })
          .from(users)
          .where(and(eq(users.institutionId, campus.id), eq(users.role, 'admin')));
        if (admin || !campus.isActive) fail(409, 'This institution already exists. Sign in to manage it.');
        const [saved] = await tx
          .select()
          .from(siteConfigTable)
          .where(eq(siteConfigTable.institutionId, campus.id));
        if (saved?.masterPasscode && !(await comparePassword(masterPasscode, saved.masterPasscode)))
          fail(403, 'Enter the existing institution passcode to complete setup');
      }
      await tx
        .insert(siteConfigTable)
        .values({
          ...branding,
          id: campus.id,
          institutionId: campus.id,
          instituteCode,
          isConfigured: true,
          masterPasscode: passcodeHash,
          modulesJson: JSON.stringify(modules ?? defaultSiteConfig.modules),
        })
        .onConflictDoUpdate({
          target: siteConfigTable.institutionId,
          set: {
            ...branding,
            isConfigured: true,
            masterPasscode: passcodeHash,
            updatedAt: new Date(),
            ...(modules ? { modulesJson: JSON.stringify(modules) } : {}),
          },
        });
      await tx
        .insert(users)
        .values({
          institutionId: campus.id,
          email: admin.email,
          fullName: admin.fullName,
          passwordHash,
          role: 'admin',
          isApproved: true,
        });
      return { instituteCode, institutionId: campus.id };
    });
  }

  static async verifyPasscode(institutionId: string, passcode: string) {
    const [row] = await db
      .select({ hash: siteConfigTable.masterPasscode })
      .from(siteConfigTable)
      .where(eq(siteConfigTable.institutionId, institutionId));
    return Boolean(row?.hash && (await comparePassword(passcode, row.hash)));
  }

  static async update(institutionId: string, patch: z.infer<typeof brandingSchema>, passcode?: string) {
    const campus = required(
      (await db.select().from(institutions).where(eq(institutions.id, institutionId)))[0],
      'Institution not found',
    );
    const { modules, ...fields } = patch;
    const changes = {
      ...fields,
      ...(modules ? { modulesJson: JSON.stringify(modules) } : {}),
      ...(passcode ? { masterPasscode: await hashPassword(passcode) } : {}),
      updatedAt: new Date(),
    };
    await db.transaction(async (tx) => {
      await tx
        .insert(siteConfigTable)
        .values({
          id: campus.id,
          institutionId,
          instituteCode: campus.code,
          isConfigured: true,
          systemName: campus.name,
          modulesJson: JSON.stringify(defaultSiteConfig.modules),
          ...changes,
        })
        .onConflictDoUpdate({ target: siteConfigTable.institutionId, set: changes });
      if (fields.systemName)
        await tx
          .update(institutions)
          .set({ name: fields.systemName })
          .where(eq(institutions.id, institutionId));
    });
    return this.getSiteConfig(institutionId);
  }
}
