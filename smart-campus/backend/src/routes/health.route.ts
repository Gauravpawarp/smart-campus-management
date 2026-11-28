import { Hono } from 'hono';
import { sql } from 'drizzle-orm';
import { db } from '../db/client.js';
export const healthRoute = new Hono();
healthRoute.get('/', async (c) => {
  try {
    await db.execute(sql`select site_config.academic_policy, sections.ends_on, users.rfid_card_id
      from site_config, sections, users limit 0`);
  } catch (err) {
    const failure = err instanceof Error ? (err.cause ?? err) as { code?: string } : {};
    if (failure.code === '42703' || failure.code === '42P01')
      return c.json({ status: 'unavailable', database: 'migration_required', error: 'Campus database migrations are pending.' }, 503);
    return c.json({ status: 'unavailable', database: 'unavailable' }, 503);
  }
  return c.json({
    status: 'online',
    system: 'Smart Campus Management System API',
    database: 'connected',
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
  });
});
