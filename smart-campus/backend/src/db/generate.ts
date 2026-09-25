import { execSync } from 'child_process';

try {
  console.log('🔄 Generating Drizzle schema migrations...');
  execSync('npx drizzle-kit generate', { stdio: 'inherit' });
  console.log('✅ Schema generation successful!');
} catch {
  console.error('❌ Schema generation failed.');
  process.exit(1);
}
