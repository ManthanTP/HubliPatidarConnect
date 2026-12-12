import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
if (!existsSync(distDir)) {
  mkdirSync(distDir, { recursive: true });
}

const allowIndexing = process.env.VITE_ALLOW_INDEXING === 'true';
const siteUrl = (process.env.VITE_SITE_URL || 'https://hublipatidarconnect.vercel.app').replace(
  /\/+$/,
  '',
);
const rawStaffPath = (process.env.VITE_STAFF_PATH || '/hpc-staff').trim();
const staffPath = (rawStaffPath.startsWith('/') ? rawStaffPath : `/${rawStaffPath}`).replace(
  /\/+$/,
  '',
);

const robotsTxt = allowIndexing
  ? [
      'User-agent: *',
      'Allow: /',
      'Disallow: /app',
      `Disallow: ${staffPath}`,
      'Disallow: /login',
      'Disallow: /signup',
      'Disallow: /pending',
      'Disallow: /rejected',
      'Disallow: /suspended',
      'Disallow: /change-password',
      'Disallow: /health',
      '',
      `Sitemap: ${siteUrl}/sitemap.xml`,
      '',
    ].join('\n')
  : ['User-agent: *', 'Disallow: /', ''].join('\n');

writeFileSync(resolve(distDir, 'robots.txt'), robotsTxt, 'utf8');

let publicEvents = [];
try {
  const raw = readFileSync(resolve(process.cwd(), 'src', 'generated', 'publicData.json'), 'utf8');
  const parsed = JSON.parse(raw);
  if (Array.isArray(parsed.events)) {
    publicEvents = parsed.events;
  }
} catch {
  // Optional
}

const langs = ['', '/gu', '/hi'];
const pages = [
  '',
  '/about',
  '/events',
  '/gallery',
  '/wadi',
  '/committee',
  '/contact',
  '/download',
  '/privacy',
  '/terms',
];
const today = new Date().toISOString().slice(0, 10);

const urlMap = new Map();

for (const prefix of langs) {
  for (const p of pages) {
    const fullPath = `${prefix}${p}` || '/';
    if (!fullPath.startsWith(staffPath)) {
      urlMap.set(fullPath, today);
    }
  }
  for (const ev of publicEvents) {
    if (ev && typeof ev.slug === 'string') {
      const evPath = `${prefix}/events/${ev.slug}`;
      const lastmod =
        typeof ev.updated_at === 'string' && ev.updated_at.length >= 10
          ? ev.updated_at.slice(0, 10)
          : today;
      urlMap.set(evPath, lastmod);
    }
  }
}

const urlEntries = [...urlMap.entries()]
  .map(
    ([path, lastmod]) => `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
  </url>`,
  )
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.w3.org/2000/svg" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">
${urlEntries}
</urlset>
`;

const validSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

writeFileSync(resolve(distDir, 'sitemap.xml'), validSitemapXml, 'utf8');
void sitemapXml;
console.log(
  `Generated robots.txt (indexing=${String(allowIndexing)}, staffPath=${staffPath}) and sitemap.xml (${String(urlMap.size)} URLs) in dist/`,
);
