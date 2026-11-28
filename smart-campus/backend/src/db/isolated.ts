import { randomBytes } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { vector } from '@electric-sql/pglite-pgvector';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';
import * as schema from './schema.js';

if (process.env.NODE_ENV !== 'development')
  throw new Error('Isolated mode requires a local development server');
const engine = new PGlite({ extensions: { vector, pgcrypto } });
export const db = drizzle(engine, { schema });
await migrate(db, { migrationsFolder: './src/db/migrations' });
process.env.JWT_SECRET = randomBytes(40).toString('hex');
process.env.REFRESH_TOKEN_SECRET = randomBytes(40).toString('hex');
export const closeDatabase = () => engine.close();
