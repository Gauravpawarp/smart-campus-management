import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { SiteConfigService as Config, lookupInstitution } from '../services/siteConfig.service.js';
import { defaultSiteConfig } from '../lib/branding.js';
import { actor, authMiddleware, campusCode } from '../middleware/authMiddleware.js';
import { fail, required } from '../lib/errors.js';
import { brandingSchema, password, setupSchema } from '../lib/validators.js';

export const siteConfigRoute = new Hono();
siteConfigRoute.get('/', async (c) => {
  const campus = await lookupInstitution(campusCode(c));
  return c.json({ success: true, data: campus ? await Config.getSiteConfig(campus.id) : defaultSiteConfig });
});
siteConfigRoute.post('/setup', async (c) =>
  c.json(await Config.setup(setupSchema.parse(await c.req.json())), 201),
);
siteConfigRoute.post('/verify-passcode', async (c) => {
  const { passcode } = z.object({ passcode: z.string().min(1).max(128) }).parse(await c.req.json());
  const campus = await lookupInstitution(campusCode(c));
  if (!campus || !(await Config.verifyPasscode(campus.id, passcode)))
    fail(401, 'Invalid institution or passcode');
  return c.json({ success: true });
});
async function authorize(c: Context, next: () => Promise<void>) {
  if (c.req.header('Authorization')) return authMiddleware(['admin'])(c, next);
  const passcode = c.req.header('x-master-passcode');
  if (!passcode) fail(403, 'Administrator credentials required');
  const campus = required(await lookupInstitution(campusCode(c)), 'Institution not found');
  if (!(await Config.verifyPasscode(campus.id, passcode))) fail(403, 'Invalid institution or passcode');
  c.set('configTenant', campus.id);
  await next();
}
async function save(c: Context) {
  const { masterPasscode, ...patch } = brandingSchema
    .extend({ masterPasscode: password.optional() })
    .parse(await c.req.json());
  const tenant = c.get('configTenant') ?? actor(c).institutionId;
  return c.json({ success: true, data: await Config.update(tenant, patch, masterPasscode) });
}
siteConfigRoute.put('/', authorize, save);
siteConfigRoute.post('/', authorize, save);
siteConfigRoute.post('/reset', authMiddleware(['admin']), async (c) => {
  const { instituteCode, isConfigured, systemName, ...fields } = defaultSiteConfig;
  return c.json({ success: true, data: await Config.update(actor(c).institutionId, fields) });
});
