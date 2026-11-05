import { Hono } from 'hono';
import { SiteConfigService } from '../services/siteConfig.service.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

export const siteConfigRoute = new Hono();

/**
 * GET /api/site-config
 * Public endpoint returning sanitized live site configuration (no secrets leaked)
 */
siteConfigRoute.get('/', async (c) => {
  try {
    const config = await SiteConfigService.getSiteConfig(false);
    return c.json({ success: true, data: config });
  } catch (error: any) {
    return c.json({ success: false, message: error.message || 'Failed to fetch site config' }, 500);
  }
});

/**
 * POST /api/site-config/verify-passcode
 * Secure server-side verification of master passcode
 */
siteConfigRoute.post('/verify-passcode', async (c) => {
  try {
    const { passcode } = await c.req.json();
    const isValid = await SiteConfigService.verifyMasterPasscode(passcode);
    if (!isValid) {
      return c.json({ success: false, message: 'Invalid master passcode' }, 401);
    }
    return c.json({ success: true, message: 'Master passcode verified successfully' });
  } catch (error: any) {
    return c.json({ success: false, message: error.message || 'Verification error' }, 500);
  }
});

/**
 * PUT /api/site-config
 * Protected endpoint to persist updated site configuration
 * Requires admin authentication or valid master passcode
 */
siteConfigRoute.put('/', async (c) => {
  try {
    const currentConfig = await SiteConfigService.getSiteConfig(true);
    // If not yet configured, allow initial setup. Otherwise enforce auth or master passcode
    if (currentConfig.isConfigured && currentConfig.masterPasscode) {
      const authHeader = c.req.header('Authorization');
      const passcodeHeader = c.req.header('x-master-passcode');

      let authorized = false;
      if (passcodeHeader && (await SiteConfigService.verifyMasterPasscode(passcodeHeader))) {
        authorized = true;
      } else if (authHeader) {
        // Run auth verification
        try {
          const authCheck = authMiddleware(['admin']);
          let nextCalled = false;
          await authCheck(c, async () => { nextCalled = true; });
          if (nextCalled) authorized = true;
        } catch {
          authorized = false;
        }
      }

      if (!authorized) {
        return c.json({ success: false, error: 'Unauthorized: Admin authentication or valid master passcode required.' }, 403);
      }
    }

    const body = await c.req.json();
    const updated = await SiteConfigService.updateSiteConfig(body);
    return c.json({ success: true, data: updated, message: 'Site configuration persisted to backend database successfully.' });
  } catch (error: any) {
    return c.json({ success: false, message: error.message || 'Failed to update site config' }, 500);
  }
});

/**
 * POST /api/site-config/reset
 * Protected endpoint to reset site configuration
 */
siteConfigRoute.post('/reset', authMiddleware(['admin']), async (c) => {
  try {
    const resetConfig = await SiteConfigService.resetSiteConfig();
    return c.json({ success: true, data: resetConfig, message: 'Site configuration reset to defaults in backend database.' });
  } catch (error: any) {
    return c.json({ success: false, message: error.message || 'Failed to reset site config' }, 500);
  }
});
