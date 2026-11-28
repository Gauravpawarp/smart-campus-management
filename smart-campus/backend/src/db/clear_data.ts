import { pool } from './postgres.js';

// All application tables (order irrelevant — TRUNCATE ... CASCADE handles FK deps)
const TABLES = [
  'institutions',
  'users',
  'courses',
  'sections',
  'enrollments',
  'timetables',
  'exam_results',
  'attendance',
  'fees',
  'hostel_rooms',
  'hostel_allocations',
  'library_books',
  'library_issues',
  'ai_embeddings',
  'site_config',
];

async function countRows(table: string): Promise<number> {
  const res = await pool.query<{ count: number }>(`SELECT COUNT(*)::int AS count FROM "${table}"`);
  return res.rows[0]?.count ?? 0;
}

async function clearDatabase() {
  const target = new URL(process.env.DATABASE_URL || 'postgres://localhost/');
  if (process.env.NODE_ENV !== 'development' || !['localhost','127.0.0.1','[::1]'].includes(target.hostname)
    || process.env.CONFIRM_CLEAR_DATABASE !== target.pathname.slice(1)) {
    throw new Error('Clearing data requires a local development database and its name in CONFIRM_CLEAR_DATABASE');
  }
  try {
    console.log('🧹 Clearing Smart Campus database (institutions, users & all module data)...');

    // Show current row counts before wiping
    let totalBefore = 0;
    for (const table of TABLES) {
      const count = await countRows(table);
      if (count > 0) console.log(`   • ${table}: ${count} rows`);
      totalBefore += count;
    }
    console.log(`📊 Total rows found: ${totalBefore}`);

    // Truncate every table in one statement
    const list = TABLES.map((t) => `"${t}"`).join(', ');
    await pool.query(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE;`);

    // Verify all tables are empty
    let totalAfter = 0;
    for (const table of TABLES) {
      totalAfter += await countRows(table);
    }

    if (totalAfter === 0) {
      console.log('✅ Database cleared successfully! All tables are empty.');
    } else {
      console.log(`⚠️ Warning: ${totalAfter} rows still remain after clearing.`);
      process.exitCode = 1;
    }
  } catch (err) {
    console.error('❌ Database clear failed:', err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

clearDatabase();
