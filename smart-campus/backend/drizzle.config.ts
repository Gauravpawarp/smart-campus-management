import { defineConfig } from 'drizzle-kit';
import dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
  dialect: 'postgresql',
  dbCredentials: {
    url:
      process.env.SUPABASE_DATABASE_URL ||
      process.env.DATABASE_URL ||
      'postgres://postgres:postgres@localhost:5432/smart_campus',
  },
});
