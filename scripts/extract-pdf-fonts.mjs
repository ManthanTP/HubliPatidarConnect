import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateSync } from 'node:zlib';

/**
 * Unpacks a WOFF v1 font file into a valid SFNT/TTF binary so jsPDF can embed Unicode subsets offline.
 */
function woffToTtf(woffBuffer) {
  const sig = woffBuffer.readUInt32BE(0);
  if (sig !== 0x774f4646) {
    throw new Error('Not a WOFF1 font buffer');
  }
  const flavor = woffBuffer.readUInt32BE(4);
  const numTables = woffBuffer.readUInt16BE(12);

  const tables = [];
  let cursor = 44;
  for (let i = 0; i < numTables; i += 1) {
    const tag = woffBuffer.readUInt32BE(cursor);
    const offset = woffBuffer.readUInt32BE(cursor + 4);
    const compLength = woffBuffer.readUInt32BE(cursor + 8);
    const origLength = woffBuffer.readUInt32BE(cursor + 12);
    const origChecksum = woffBuffer.readUInt32BE(cursor + 16);
    cursor += 20;

    const rawSlice = woffBuffer.subarray(offset, offset + compLength);
    const data = compLength < origLength ? inflateSync(rawSlice) : rawSlice;
    const paddedLen = (data.length + 3) & ~3;
    const padded = Buffer.alloc(paddedLen);
    data.copy(padded);

    tables.push({ tag, origChecksum, origLength, padded });
  }

  let maxPow2 = 0;
  let searchRange = 16;
  while (searchRange * 2 <= numTables * 16) {
    searchRange *= 2;
    maxPow2 += 1;
  }
  const entrySelector = maxPow2;
  const rangeShift = numTables * 16 - searchRange;

  const headerSize = 12 + numTables * 16;
  const totalDataSize = tables.reduce((acc, t) => acc + t.padded.length, 0);
  const out = Buffer.alloc(headerSize + totalDataSize);

  out.writeUInt32BE(flavor, 0);
  out.writeUInt16BE(numTables, 4);
  out.writeUInt16BE(searchRange, 6);
  out.writeUInt16BE(entrySelector, 8);
  out.writeUInt16BE(rangeShift, 10);

  let recordOffset = 12;
  let dataOffset = headerSize;
  for (const t of tables) {
    out.writeUInt32BE(t.tag, recordOffset);
    out.writeUInt32BE(t.origChecksum, recordOffset + 4);
    out.writeUInt32BE(dataOffset, recordOffset + 8);
    out.writeUInt32BE(t.origLength, recordOffset + 12);
    recordOffset += 16;

    t.padded.copy(out, dataOffset);
    dataOffset += t.padded.length;
  }

  return out;
}

const outDir = resolve(process.cwd(), 'public', 'fonts', 'pdf');
mkdirSync(outDir, { recursive: true });

const sources = [
  {
    src: 'node_modules/@fontsource/poppins/files/poppins-latin-400-normal.woff',
    dest: 'Poppins-Regular.ttf',
  },
  {
    src: 'node_modules/@fontsource/noto-sans-gujarati/files/noto-sans-gujarati-gujarati-400-normal.woff',
    dest: 'NotoSansGujarati-Regular.ttf',
  },
  {
    src: 'node_modules/@fontsource/noto-sans-devanagari/files/noto-sans-devanagari-devanagari-400-normal.woff',
    dest: 'NotoSansDevanagari-Regular.ttf',
  },
];

for (const item of sources) {
  const woff = readFileSync(resolve(process.cwd(), item.src));
  const ttf = woffToTtf(woff);
  writeFileSync(resolve(outDir, item.dest), ttf);
  console.log(`Extracted ${item.dest} (${String(ttf.length)} bytes)`);
}
