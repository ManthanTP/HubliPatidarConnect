import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const target = resolve(process.cwd(), 'src/lib/database.types.ts');
const useLocal = process.argv.includes('--local');
const cmd = useLocal
  ? 'npx supabase gen types typescript --local'
  : 'npx supabase gen types typescript --remote';

try {
  const output = execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
  writeFileSync(target, output, 'utf8');
  console.log(`Updated ${target}`);
} catch (error) {
  console.error(
    'Failed to generate Supabase types. Ensure `supabase link` has been run (or pass `--local` in CI with local Supabase running).',
  );
  process.exit(
    error instanceof Error && 'status' in error && typeof error.status === 'number'
      ? error.status
      : 1,
  );
}
