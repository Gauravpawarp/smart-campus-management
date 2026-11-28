import { db, pool } from './postgres.js';
import { migrate } from 'drizzle-orm/node-postgres/migrator';

const mode = process.env.DB_MODE ?? 'migrate';

async function runMigrations() {
  try {
    console.log(`🔄 Running Drizzle database ${mode}...`);
    await migrate(db, { migrationsFolder: './src/db/migrations' });
    if (mode === 'push') {
      console.log('✅ Database schema push successful!');
    } else {
      console.log('✅ Database migration successful!');
    }
  } catch (err) {
    console.error(`❌ Database ${mode} failed:`, err);
    process.exit(1);
  } finally {
    await pool.end();
  }
}

runMigrations();
