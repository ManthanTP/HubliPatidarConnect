import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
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

const publicPaths = ['/', '/about', '/gu', '/gu/about', '/hi', '/hi/about'];
const today = new Date().toISOString().slice(0, 10);

const urlEntries = publicPaths
  .filter((p) => !p.startsWith(staffPath))
  .map(
    (path) => `  <url>
    <loc>${siteUrl}${path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>weekly</changefreq>
  </url>`,
  )
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlEntries}
</urlset>
`;

writeFileSync(resolve(distDir, 'sitemap.xml'), sitemapXml, 'utf8');
console.log(
  `Generated robots.txt (indexing=${String(allowIndexing)}, staffPath=${staffPath}) and sitemap.xml in dist/`,
);
