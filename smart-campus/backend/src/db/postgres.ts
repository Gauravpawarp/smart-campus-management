import 'dotenv/config';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema.js';
const connectionString = process.env.SUPABASE_DATABASE_URL || process.env.DATABASE_URL;
if (!connectionString)
  throw new Error('Set SUPABASE_DATABASE_URL or DATABASE_URL for your campus PostgreSQL database');
const isHosted = /supabase\.(co|com)|neon\.tech|render\.com|railway\.app/i.test(connectionString);
export const pool = new pg.Pool({
  connectionString,
  ssl: isHosted ? { rejectUnauthorized: false } : undefined,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
});
export const db = drizzle(pool, { schema });
export const closeDatabase = () => pool.end();
