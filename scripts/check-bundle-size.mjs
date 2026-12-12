import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { gzipSync } from 'node:zlib';

const MAX_PUBLIC_JS_GZIP_BYTES = 150 * 1024;
const distDir = resolve(process.cwd(), 'dist');
const indexPath = resolve(distDir, 'index.html');

if (!existsSync(indexPath)) {
  console.error('dist/index.html not found. Run `npm run build` first.');
  process.exit(1);
}

const html = readFileSync(indexPath, 'utf8');
const scriptMatches = [
  ...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="(\/assets\/[^"]+\.js)"/g),
];
const uniqueAssetPaths = [...new Set(scriptMatches.map((m) => m[1]).filter(Boolean))];

let totalGzipBytes = 0;
for (const assetUrl of uniqueAssetPaths) {
  if (!assetUrl) continue;
  const filePath = resolve(distDir, assetUrl.replace(/^\//, ''));
  if (!existsSync(filePath)) continue;
  const content = readFileSync(filePath);
  const gzBytes = gzipSync(content).length;
  totalGzipBytes += gzBytes;
  console.log(`Public JS asset ${assetUrl}: ${(gzBytes / 1024).toFixed(2)} KB gzip`);
}

console.log(
  `Total public initial JS: ${(totalGzipBytes / 1024).toFixed(2)} KB gzip (limit: ${(MAX_PUBLIC_JS_GZIP_BYTES / 1024).toFixed(0)} KB)`,
);

if (totalGzipBytes === 0) {
  console.error('No public JS assets detected in dist/index.html.');
  process.exit(1);
}

if (totalGzipBytes > MAX_PUBLIC_JS_GZIP_BYTES) {
  console.error(
    `Public page JS budget exceeded: ${(totalGzipBytes / 1024).toFixed(2)} KB > 150 KB gzip`,
  );
  process.exit(1);
}
