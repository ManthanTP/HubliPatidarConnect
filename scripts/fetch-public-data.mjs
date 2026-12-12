import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

function loadEnvFallback() {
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
        if (!(k in process.env)) {
          process.env[k] = v;
        }
      }
    } catch {
      // Optional local env files
    }
  }
}

loadEnvFallback();

const outFile = resolve(process.cwd(), 'src', 'generated', 'publicData.json');
mkdirSync(resolve(process.cwd(), 'src', 'generated'), { recursive: true });

const defaultData = {
  generatedAt: new Date().toISOString(),
  events: [],
  photos: [],
  committee: [],
  pages: [],
  settings: {
    wadi_address: 'Hubli Patidar Samaj Wadi, Hubballi, Karnataka',
    wadi_manager_name: 'Samaj Wadi Office',
    wadi_manager_phone: '',
    public_contact_email: '',
    public_contact_phone: '',
    apk_url: '',
  },
};

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;

async function fetchJson(path) {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

async function fetchRpc(fnName) {
  const res = await fetch(`${supabaseUrl}/rest/v1/rpc/${fnName}`, {
    method: 'POST',
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${anonKey}`,
      'Content-Type': 'application/json',
    },
    body: '{}',
  });
  if (!res.ok) return null;
  return res.json();
}

if (!supabaseUrl || !anonKey) {
  writeFileSync(outFile, `${JSON.stringify(defaultData, null, 2)}\n`, 'utf8');
  console.log(
    'No Supabase env vars configured for public data fetch; wrote empty fallback publicData.json.',
  );
  process.exit(0);
}

try {
  const [events, photos, committee, pages, settingsRows] = await Promise.all([
    fetchJson(
      'events?select=id,slug,title_en,title_gu,title_hi,description_en,description_gu,description_hi,starts_at,ends_at,venue,cover_url,updated_at&is_public=eq.true&order=starts_at.desc&limit=100',
    ),
    fetchJson(
      'event_photos?select=id,event_id,photo_url,thumbnail_url,caption,created_at&is_public=eq.true&order=created_at.desc&limit=200',
    ),
    fetchRpc('get_public_committee'),
    fetchJson(
      'pages?select=slug,title_en,title_gu,title_hi,body_en,body_gu,body_hi,updated_at&is_public=eq.true',
    ),
    fetchJson('app_settings?select=key,value&is_public=eq.true'),
  ]);

  const settings = { ...defaultData.settings };
  if (Array.isArray(settingsRows)) {
    for (const row of settingsRows) {
      if (
        row &&
        typeof row.key === 'string' &&
        typeof row.value === 'string' &&
        row.key in settings
      ) {
        settings[row.key] = row.value;
      }
    }
  }

  const output = {
    generatedAt: new Date().toISOString(),
    events: Array.isArray(events) ? events : [],
    photos: Array.isArray(photos) ? photos : [],
    committee: Array.isArray(committee) ? committee : [],
    pages: Array.isArray(pages) ? pages : [],
    settings,
  };

  writeFileSync(outFile, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(
    `Fetched public SSG data: ${String(output.events.length)} events, ${String(output.photos.length)} photos, ${String(output.committee.length)} committee entries.`,
  );
} catch (err) {
  writeFileSync(outFile, `${JSON.stringify(defaultData, null, 2)}\n`, 'utf8');
  console.warn('Public SSG data fetch failed (using offline fallback):', err);
}
