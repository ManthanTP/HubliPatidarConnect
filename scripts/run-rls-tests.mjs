import { execSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const requireDb = process.argv.includes('--require-db') || Boolean(process.env.CI);
const testsDir = resolve(process.cwd(), 'supabase/tests');
const sqlFiles = readdirSync(testsDir)
  .filter((file) => file.endsWith('.sql'))
  .sort();

function resolveDbUrl() {
  if (process.env.SUPABASE_DB_URL) return process.env.SUPABASE_DB_URL;
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;

  try {
    const output = execSync('npx supabase status -o env', {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    const match = output.match(/^DB_URL=(.+)$/m);
    return match?.[1]?.replace(/^["']|["']$/g, '').trim() ?? null;
  } catch {
    return null;
  }
}

const dbUrl = resolveDbUrl();

if (!dbUrl) {
  if (requireDb) {
    console.error('No running Supabase/Postgres database found for RLS/grants SQL tests.');
    process.exit(1);
  }
  console.log(
    'No local Postgres detected (Docker/Supabase not running). Running static migration grants & allowlist test...',
  );
  execSync('npx vitest run tests/unit/grants-allowlist.test.ts', { stdio: 'inherit' });
  process.exit(0);
}

for (const file of sqlFiles) {
  const fullPath = resolve(testsDir, file);
  console.log(`Running RLS/grants SQL suite: ${file}`);
  execSync(`psql "${dbUrl}" -v ON_ERROR_STOP=1 -f "${fullPath}"`, { stdio: 'inherit' });
}

console.log('All RLS and table grant SQL checks passed.');
