import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';

export interface ExportMemberRow {
  full_name: string;
  full_name_local: string | null;
  family_name: string;
  group_name: string;
  blood_group: string | null;
  area: string | null;
  occupation: string | null;
  phone: string | null;
  firms: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary);
}

async function fetchFontBase64(path: string): Promise<string | null> {
  try {
    const res = await fetch(path);
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    return arrayBufferToBase64(buf);
  } catch {
    return null;
  }
}

export function detectTextFont(
  text: string,
): 'NotoSansGujarati' | 'NotoSansDevanagari' | 'Poppins' {
  if (/[\u0A80-\u0AFF]/.test(text)) return 'NotoSansGujarati';
  if (/[\u0900-\u097F]/.test(text)) return 'NotoSansDevanagari';
  return 'Poppins';
}

export async function generateDirectoryPdf(rows: ExportMemberRow[]): Promise<Blob> {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  const [poppinsB64, gujB64, devB64] = await Promise.all([
    fetchFontBase64('/fonts/pdf/Poppins-Regular.ttf'),
    fetchFontBase64('/fonts/pdf/NotoSansGujarati-Regular.ttf'),
    fetchFontBase64('/fonts/pdf/NotoSansDevanagari-Regular.ttf'),
  ]);

  if (poppinsB64) {
    doc.addFileToVFS('Poppins-Regular.ttf', poppinsB64);
    doc.addFont('Poppins-Regular.ttf', 'Poppins', 'normal');
    doc.setFont('Poppins', 'normal');
  }
  if (gujB64) {
    doc.addFileToVFS('NotoSansGujarati-Regular.ttf', gujB64);
    doc.addFont('NotoSansGujarati-Regular.ttf', 'NotoSansGujarati', 'normal');
  }
  if (devB64) {
    doc.addFileToVFS('NotoSansDevanagari-Regular.ttf', devB64);
    doc.addFont('NotoSansDevanagari-Regular.ttf', 'NotoSansDevanagari', 'normal');
  }

  const loadedFonts = doc.getFontList();
  const safeFont = (desired: 'Poppins' | 'NotoSansGujarati' | 'NotoSansDevanagari') => {
    if (desired in loadedFonts) {
      doc.setFont(desired, 'normal');
    } else if ('Poppins' in loadedFonts) {
      doc.setFont('Poppins', 'normal');
    }
  };

  doc.setFillColor(92, 16, 49);
  doc.rect(0, 0, 595, 68, 'F');
  doc.setTextColor(255, 255, 255);
  safeFont('Poppins');
  doc.setFontSize(18);
  doc.text('Hubli Patidar Connect — Member Directory', 36, 42);

  doc.setTextColor(42, 11, 27);
  let y = 96;

  for (const row of rows) {
    if (y > 780) {
      doc.addPage();
      y = 48;
    }

    safeFont('Poppins');
    doc.setFontSize(11);
    doc.text(`${row.full_name}  (${row.group_name})`, 36, y);

    if (row.full_name_local) {
      safeFont(detectTextFont(row.full_name_local));
      doc.setFontSize(10);
      doc.text(row.full_name_local, 320, y);
    }

    y += 15;
    safeFont('Poppins');
    doc.setFontSize(9);
    const metaParts = [
      row.family_name,
      row.area ?? '',
      row.blood_group ? `Blood: ${row.blood_group}` : '',
      row.phone ? `Tel: ${row.phone}` : 'Phone hidden',
      row.firms ? `Firm: ${row.firms}` : '',
    ].filter(Boolean);
    doc.text(metaParts.join('  |  '), 36, y);

    doc.setDrawColor(240, 212, 224);
    doc.line(36, y + 6, 559, y + 6);
    y += 22;
  }

  return doc.output('blob');
}

export function exportDirectoryExcel(
  rows: ExportMemberRow[],
  filename = 'hpc-directory.xlsx',
): void {
  const sheet = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'Directory');
  XLSX.writeFile(wb, filename);
}

export function downloadBulkImportTemplate(): void {
  const sample = [
    {
      family_name: 'Patel Family (Keshwapur)',
      full_name: 'Ramesh Patel',
      full_name_local: 'રમેશ પટેલ',
      phone: '9845012345',
      email: 'ramesh@example.com',
      group_id: 'moti-samaj',
      area: 'Keshwapur',
      blood_group: 'O+',
      is_blood_donor: true,
      occupation: 'Trader',
    },
  ];
  const sheet = XLSX.utils.json_to_sheet(sample);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheet, 'MembersTemplate');
  XLSX.writeFile(wb, 'hpc-import-template.xlsx');
}

export async function parseImportFile(file: File): Promise<Array<Record<string, unknown>>> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: 'array' });
  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) return [];
  const sheet = wb.Sheets[firstSheet];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);
}
