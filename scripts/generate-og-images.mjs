import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';

const ogDir = resolve(process.cwd(), 'public', 'og');
mkdirSync(ogDir, { recursive: true });

const OG_PAGES = [
  {
    key: 'home',
    title: 'Hubli Patidar Connect',
    subtitle: 'Hubli Patidar Samaj Community Platform',
  },
  {
    key: 'about',
    title: 'About Hubli Patidar Samaj',
    subtitle: 'Unity, Heritage & Community in Hubballi',
  },
  { key: 'events', title: 'Samaj Events', subtitle: 'Community Gatherings & Festivals' },
  { key: 'gallery', title: 'Community Gallery', subtitle: 'Moments from Samaj Celebrations' },
  { key: 'wadi', title: 'Samaj Wadi & Rules', subtitle: 'Hubballi Patidar Samaj Wadi Information' },
  {
    key: 'committee',
    title: 'Samaj Committee',
    subtitle: 'Office Bearers Across Our Four Mandals',
  },
  { key: 'contact', title: 'Contact Samaj', subtitle: 'Hubballi, Karnataka, India' },
  { key: 'download', title: 'Download the App', subtitle: 'Android & Web Community Access' },
  { key: 'privacy', title: 'Privacy Policy', subtitle: 'Member Privacy & Data Protection' },
  { key: 'terms', title: 'Terms of Community Use', subtitle: 'Hubli Patidar Connect Guidelines' },
];

function escXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

for (const item of OG_PAGES) {
  const svg = `<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#5C1031" />
      <stop offset="100%" stop-color="#470C26" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#bg)" />
  <circle cx="1060" cy="110" r="240" fill="#D11D6E" opacity="0.16" />
  <circle cx="140" cy="540" r="190" fill="#C99A2E" opacity="0.12" />
  <rect x="84" y="88" width="96" height="8" rx="4" fill="#C99A2E" />
  <text x="84" y="156" fill="#FDECF3" font-family="Poppins, Arial, sans-serif" font-size="28" font-weight="600">HUBLI PATIDAR SAMAJ</text>
  <text x="84" y="290" fill="#FFFFFF" font-family="Poppins, Arial, sans-serif" font-size="62" font-weight="700">${escXml(item.title)}</text>
  <text x="84" y="362" fill="#F7C6DA" font-family="Poppins, Arial, sans-serif" font-size="32" font-weight="500">${escXml(item.subtitle)}</text>
  <rect x="84" y="510" width="320" height="54" rx="27" fill="#C81E6B" />
  <text x="244" y="546" text-anchor="middle" fill="#FFFFFF" font-family="Poppins, Arial, sans-serif" font-size="24" font-weight="600">Hubli Patidar Connect</text>
</svg>`;

  const pngBuffer = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  writeFileSync(resolve(ogDir, `${item.key}.png`), pngBuffer);
}

console.log(`Generated ${String(OG_PAGES.length)} branded 1200x630 OG PNG images in public/og/`);
