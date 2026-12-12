import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const FORBIDDEN_CLIENT_PATTERNS = [
  /service_role/i,
  /SUPABASE_SERVICE_ROLE_KEY/,
  /FCM_SERVICE_ACCOUNT/,
  /BEGIN PRIVATE KEY/,
  /-----BEGIN RSA PRIVATE KEY-----/,
];

function walkFiles(dir, result = []) {
  if (!existsSync(dir)) return result;
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === '.git' || entry === 'build' || entry === '.gradle') {
      continue;
    }
    const full = resolve(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      walkFiles(full, result);
    } else if (/\.(ts|tsx|js|mjs|json|html|xml|kt|java|gradle)$/i.test(entry)) {
      result.push(full);
    }
  }
  return result;
}

let failures = 0;

// 1. Check client source, build dist, and Android project for leaked secrets
for (const targetDir of ['src', 'dist', 'android']) {
  for (const file of walkFiles(resolve(process.cwd(), targetDir))) {
    const content = readFileSync(file, 'utf8');
    for (const pattern of FORBIDDEN_CLIENT_PATTERNS) {
      if (pattern.test(content)) {
        console.error(`SECURITY VIOLATION: Forbidden pattern ${String(pattern)} found in ${file}`);
        failures += 1;
      }
    }
  }
}

// 2. Check Vercel security headers per PRD 9
const vercelRaw = readFileSync(resolve(process.cwd(), 'vercel.json'), 'utf8');
for (const required of [
  'Content-Security-Policy',
  'X-Content-Type-Options',
  'Referrer-Policy',
  "frame-ancestors 'none'",
]) {
  if (!vercelRaw.includes(required)) {
    console.error(`SECURITY VIOLATION: vercel.json missing required header/directive: ${required}`);
    failures += 1;
  }
}

// 3. Check every public CREATE TABLE across all migrations appears in grants-allowlist.json
const allowlist = JSON.parse(
  readFileSync(resolve(process.cwd(), 'supabase', 'tests', 'grants-allowlist.json'), 'utf8'),
);
const migDir = resolve(process.cwd(), 'supabase', 'migrations');
const sqlText = readdirSync(migDir)
  .filter((f) => f.endsWith('.sql'))
  .map((f) => readFileSync(resolve(migDir, f), 'utf8'))
  .join('\n');

for (const match of sqlText.matchAll(/CREATE TABLE IF NOT EXISTS public\.([a-z0-9_]+)/gi)) {
  const tableName = match[1];
  if (!tableName || !(tableName in allowlist.tables)) {
    console.error(
      `SECURITY VIOLATION: public.${String(tableName)} missing from grants-allowlist.json`,
    );
    failures += 1;
  }
  const rlsPattern = new RegExp(`ALTER TABLE public\\.${tableName} ENABLE ROW LEVEL SECURITY`, 'i');
  if (!rlsPattern.test(sqlText)) {
    console.error(`SECURITY VIOLATION: public.${tableName} missing ENABLE ROW LEVEL SECURITY`);
    failures += 1;
  }
}

if (failures > 0) {
  process.exit(1);
}
console.log(
  'Security audit passed: no secrets in client/APK, Vercel headers verified, all tables RLS + allowlist covered.',
);
