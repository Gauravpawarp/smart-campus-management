import { randomBytes } from 'node:crypto';
import { afterAll, vi } from 'vitest';

process.env.JWT_SECRET = randomBytes(40).toString('hex');
process.env.REFRESH_TOKEN_SECRET = randomBytes(40).toString('hex');
process.env.CAMPUS_SETUP_KEY = randomBytes(32).toString('hex');
process.env.CAMPUS_AI_ENABLED = 'true';
delete process.env.OPENAI_API_KEY;
delete process.env.RAZORPAY_KEY_ID;
delete process.env.RAZORPAY_KEY_SECRET;

// The real client (which reads .env) is never imported by the test suite.
vi.mock('../src/db/client.js', async () => {
  const { PGlite } = await import('@electric-sql/pglite');
  const { vector } = await import('@electric-sql/pglite-pgvector');
  const { pgcrypto } = await import('@electric-sql/pglite/contrib/pgcrypto');
  const { drizzle } = await import('drizzle-orm/pglite');
  const { migrate } = await import('drizzle-orm/pglite/migrator');
  const schema = await import('../src/db/schema.js');
  const engine = new PGlite({ extensions: { vector, pgcrypto } });
  const db = drizzle(engine, { schema });
  await migrate(db, { migrationsFolder: './src/db/migrations' });
  afterAll(() => engine.close());
  return { db };
});
