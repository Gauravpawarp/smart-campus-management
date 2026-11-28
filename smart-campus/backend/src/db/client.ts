import 'dotenv/config';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import type * as schema from './schema.js';

type Rows<T> = { rows: T[] };
interface CampusResult extends PgQueryResultHKT {
  type: Rows<this['row']>;
}
const connection =
  process.env.CAMPUS_ISOLATED === '1' ? await import('./isolated.js') : await import('./postgres.js');
export const db: PgDatabase<CampusResult, typeof schema> = connection.db;
export const closeDatabase = connection.closeDatabase;
