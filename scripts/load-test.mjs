/**
 * Concurrent load test simulating 200 concurrent users across directory, search, and events endpoints.
 * Usage:
 *   LOADTEST_BEARER_TOKEN="<user-jwt>" node scripts/load-test.mjs
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadLocalEnv() {
  for (const file of ['.env.local', '.env']) {
    try {
      const content = readFileSync(resolve(process.cwd(), file), 'utf8');
      for (const line of content.split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const idx = trimmed.indexOf('=');
        if (idx <= 0) continue;
        const k = trimmed.slice(0, idx).trim();
        const v = trimmed.slice(idx + 1).trim();
        if (!(k in process.env)) process.env[k] = v;
      }
    } catch {
      // Optional
    }
  }
}

loadLocalEnv();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
const bearer = process.env.LOADTEST_BEARER_TOKEN || anonKey;
const CONCURRENCY = Number.parseInt(process.env.LOADTEST_CONCURRENCY || '200', 10);
const REQUESTS_PER_USER = Number.parseInt(process.env.LOADTEST_ITERATIONS || '3', 10);

if (!supabaseUrl || !anonKey) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const TARGETS = [
  {
    name: 'events_public_read',
    method: 'GET',
    path: '/rest/v1/events?select=id,slug,title_en,starts_at,venue&limit=20',
    body: null,
  },
  {
    name: 'directory_persons_page',
    method: 'GET',
    path: '/rest/v1/persons?select=id,full_name,group_id,area,blood_group&order=id.asc&limit=20',
    body: null,
  },
  {
    name: 'search_all_rpc',
    method: 'POST',
    path: '/rest/v1/rpc/search_all',
    body: JSON.stringify({ p_query: 'Patel', p_limit: 20 }),
  },
];

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.floor((p / 100) * sorted.length));
  return sorted[idx] ?? 0;
}

async function runWorker(latencies, errors) {
  for (let i = 0; i < REQUESTS_PER_USER; i += 1) {
    const target = TARGETS[i % TARGETS.length];
    const start = performance.now();
    try {
      const res = await fetch(`${supabaseUrl}${target.path}`, {
        method: target.method,
        headers: {
          apikey: anonKey,
          Authorization: `Bearer ${bearer}`,
          'Content-Type': 'application/json',
        },
        body: target.body,
      });
      await res.arrayBuffer();
      latencies.push(performance.now() - start);
      if (!res.ok) {
        errors.push(`${target.name}: HTTP ${String(res.status)}`);
      }
    } catch (err) {
      errors.push(`${target.name}: ${err instanceof Error ? err.message : 'network error'}`);
    }
  }
}

const latencies = [];
const errors = [];
const suiteStart = performance.now();

await Promise.all(Array.from({ length: CONCURRENCY }, () => runWorker(latencies, errors)));

const elapsedSec = ((performance.now() - suiteStart) / 1000).toFixed(2);
latencies.sort((a, b) => a - b);

console.log(
  JSON.stringify(
    {
      concurrency: CONCURRENCY,
      totalRequests: CONCURRENCY * REQUESTS_PER_USER,
      elapsedSeconds: Number(elapsedSec),
      errorCount: errors.length,
      p50Ms: Math.round(percentile(latencies, 50)),
      p95Ms: Math.round(percentile(latencies, 95)),
      p99Ms: Math.round(percentile(latencies, 99)),
      sampleErrors: errors.slice(0, 5),
    },
    null,
    2,
  ),
);
