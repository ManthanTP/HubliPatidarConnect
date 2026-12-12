import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { jsPDF } from 'jspdf';
import { describe, expect, it } from 'vitest';
import { detectTextFont } from '@/lib/directoryExport';

describe('Phase 5 Directory PDF font & Gujarati/Devanagari glyph support', () => {
  it('detects Gujarati, Devanagari, and Latin script fonts accurately', () => {
    expect(detectTextFont('રમેશ પટેલ')).toBe('NotoSansGujarati');
    expect(detectTextFont('रमेश पटेल')).toBe('NotoSansDevanagari');
    expect(detectTextFont('Ramesh Patel')).toBe('Poppins');
  });

  it('embeds Poppins, NotoSansGujarati, and NotoSansDevanagari TTF fonts into jsPDF', () => {
    const fontDir = resolve(process.cwd(), 'public', 'fonts', 'pdf');
    const fonts = [
      { file: 'Poppins-Regular.ttf', alias: 'Poppins' },
      { file: 'NotoSansGujarati-Regular.ttf', alias: 'NotoSansGujarati' },
      { file: 'NotoSansDevanagari-Regular.ttf', alias: 'NotoSansDevanagari' },
    ];

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    for (const f of fonts) {
      const buf = readFileSync(resolve(fontDir, f.file));
      expect(buf.byteLength).toBeGreaterThan(1000);
      // Verify SFNT TrueType header
      expect(buf.readUInt32BE(0)).toBe(0x00010000);
      doc.addFileToVFS(f.file, buf.toString('base64'));
      doc.addFont(f.file, f.alias, 'normal');
    }

    const fontList = doc.getFontList();
    expect(fontList).toHaveProperty('Poppins');
    expect(fontList).toHaveProperty('NotoSansGujarati');
    expect(fontList).toHaveProperty('NotoSansDevanagari');

    doc.setFont('NotoSansGujarati', 'normal');
    doc.text('રમેશ પટેલ', 40, 60);
    doc.setFont('NotoSansDevanagari', 'normal');
    doc.text('रमेश पटेल', 40, 80);

    const pdfString = doc.output('datauristring');
    expect(pdfString.startsWith('data:application/pdf')).toBe(true);
  });
});
