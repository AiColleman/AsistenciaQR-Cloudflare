import { encodeQrMatrix } from '../credentials/qr_matrix.js';

export interface FamilyFlyerItem {
  schoolName: string;
  academicYearName: string;
  studentName: string;
  studentCode: string;
  sectionLabel: string;
  rawCode: string;
  qrPayload: string;
}

function pdfEscape(text: string): string {
  const cleaned = String(text || '')
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[^\x20-\xFF]/g, ' ')
    .trim();
  let out = '';
  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const code = cleaned.charCodeAt(i);
    if (ch === '\\' || ch === '(' || ch === ')') {
      out += '\\' + ch;
    } else if (code > 126) {
      out += '\\' + code.toString(8).padStart(3, '0');
    } else {
      out += ch;
    }
  }
  return out;
}

function truncate(text: string, maxLen: number): string {
  const s = String(text || '').trim();
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}.` : s;
}

function renderFlyerBlock(x: number, y: number, w: number, h: number, item: FamilyFlyerItem): string {
  const cmds: string[] = [];
  cmds.push('q');
  // Fondo marfil suave (#FFFDF9) y borde punteado de corte
  cmds.push('0.998 0.992 0.976 rg');
  cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  cmds.push('[3 3] 0 d 0.75 0.65 0.60 RG 0.7 w');
  cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);
  cmds.push('[] 0 d');

  // Franja institucional borgoña (#7A243A)
  const headH = 38;
  cmds.push('0.478 0.141 0.227 rg');
  cmds.push(`${x.toFixed(2)} ${(y + h - headH).toFixed(2)} ${w.toFixed(2)} ${headH.toFixed(2)} re f`);
  cmds.push('0.910 0.706 0.604 rg');
  cmds.push(`${x.toFixed(2)} ${(y + h - headH - 2).toFixed(2)} ${w.toFixed(2)} 2.00 re f`);

  cmds.push('1 0.969 0.945 rg');
  cmds.push(`BT /F2 9.5 Tf ${(x + 12).toFixed(2)} ${(y + h - 16).toFixed(2)} Td (${pdfEscape(truncate(item.schoolName, 40))}) Tj ET`);
  cmds.push('0.949 0.808 0.733 rg');
  cmds.push(
    `BT /F1 7 Tf ${(x + 12).toFixed(2)} ${(y + h - 28).toFixed(2)} Td (${pdfEscape(
      `INVITACION AL PORTAL FAMILIAR · ANO ${item.academicYearName || '2026'}`
    )}) Tj ET`
  );

  // Recuadro del estudiante
  const boxY = y + h - headH - 44;
  cmds.push('0.97 0.94 0.91 rg');
  cmds.push(`${(x + 12).toFixed(2)} ${boxY.toFixed(2)} ${(w - 24).toFixed(2)} 34.00 re f`);
  cmds.push('0.173 0.137 0.125 rg');
  cmds.push(
    `BT /F2 9.5 Tf ${(x + 18).toFixed(2)} ${(boxY + 20).toFixed(2)} Td (${pdfEscape(
      truncate(`${item.studentName} (${item.studentCode})`, 44)
    )}) Tj ET`
  );
  cmds.push('0.42 0.34 0.31 rg');
  cmds.push(
    `BT /F1 7.5 Tf ${(x + 18).toFixed(2)} ${(boxY + 8).toFixed(2)} Td (${pdfEscape(
      truncate(item.sectionLabel, 50)
    )}) Tj ET`
  );

  // Código QR escaneable a la izquierda
  const qrSize = 96;
  const qrX = x + 12;
  const qrY = boxY - qrSize - 14;
  cmds.push('1 1 1 rg');
  cmds.push(`${qrX.toFixed(2)} ${qrY.toFixed(2)} ${qrSize.toFixed(2)} ${qrSize.toFixed(2)} re f`);
  cmds.push('0.84 0.77 0.72 RG 0.6 w');
  cmds.push(`${qrX.toFixed(2)} ${qrY.toFixed(2)} ${qrSize.toFixed(2)} ${qrSize.toFixed(2)} re S`);

  const safePayload =
    Buffer.byteLength(item.qrPayload, 'utf8') <= 82 ? item.qrPayload : item.rawCode;
  const matrix = encodeQrMatrix(safePayload);
  const quiet = 5;
  const mod = (qrSize - quiet * 2) / matrix.length;
  cmds.push('0.12 0.09 0.11 rg');
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix.length; c++) {
      if (!matrix[r][c]) continue;
      const mx = qrX + quiet + c * mod;
      const my = qrY + qrSize - quiet - (r + 1) * mod;
      cmds.push(`${mx.toFixed(2)} ${my.toFixed(2)} ${mod.toFixed(2)} ${mod.toFixed(2)} re f`);
    }
  }

  // Pasos e código manual a la derecha
  const rightX = qrX + qrSize + 12;
  cmds.push('0.478 0.141 0.227 rg');
  cmds.push(`BT /F2 7.5 Tf ${rightX.toFixed(2)} ${(qrY + qrSize - 10).toFixed(2)} Td (PASOS PARA EL APODERADO:) Tj ET`);
  cmds.push('0.22 0.17 0.15 rg');
  const steps = [
    '1. Escanea el QR con tu celular.',
    '2. Registra tu celular, correo y',
    '   crea tu contrasena personal.',
    '3. Consulta a diario el ingreso',
    '   y asistencia de tu hijo(a).',
  ];
  steps.forEach((line, idx) => {
    cmds.push(`BT /F1 7 Tf ${rightX.toFixed(2)} ${(qrY + qrSize - 23 - idx * 10.5).toFixed(2)} Td (${pdfEscape(line)}) Tj ET`);
  });

  // Píldora del código manual de un solo uso
  cmds.push('0.96 0.90 0.92 rg');
  cmds.push(`${rightX.toFixed(2)} ${qrY.toFixed(2)} ${(w - (rightX - x) - 12).toFixed(2)} 22.00 re f`);
  cmds.push('0.478 0.141 0.227 rg');
  cmds.push(`BT /F2 8.5 Tf ${(rightX + 6).toFixed(2)} ${(qrY + 7).toFixed(2)} Td (${pdfEscape(item.rawCode)}) Tj ET`);

  // Nota inferior de seguridad
  cmds.push('0.45 0.38 0.35 rg');
  cmds.push(
    `BT /F1 6.2 Tf ${(x + 12).toFixed(2)} ${(y + 8).toFixed(2)} Td (Codigo personal de un solo uso. Si tienes otro hijo en el colegio, escanea su volante con el mismo correo.) Tj ET`
  );

  cmds.push('Q');
  return cmds.join('\n');
}

export function generateFamilyFlyersPdf(items: FamilyFlyerItem[]): Buffer {
  const pageW = 595.28; // A4 ancho pt
  const pageH = 841.89; // A4 alto pt
  const marginX = 24;
  const marginY = 28;
  const gapX = 16;
  const gapY = 18;
  const cardW = (pageW - marginX * 2 - gapX) / 2;
  const cardH = (pageH - marginY * 2 - gapY * 2) / 3; // 6 volantes por hoja A4 (2x3)

  const pages: string[] = [];
  for (let i = 0; i < items.length; i += 6) {
    const chunk = items.slice(i, i + 6);
    const blocks: string[] = [];
    chunk.forEach((item, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2); // 0 arriba, 1 medio, 2 abajo
      const bx = marginX + col * (cardW + gapX);
      const by = pageH - marginY - (row + 1) * cardH - row * gapY;
      blocks.push(renderFlyerBlock(bx, by, cardW, cardH, item));
    });
    pages.push(blocks.join('\n'));
  }

  if (pages.length === 0) {
    pages.push('BT /F1 12 Tf 40 780 Td (Sin volantes para generar.) Tj ET');
  }

  const objects: string[] = [];
  const pageObjIds: number[] = [];
  let nextId = 5;
  const pageEntries = pages.map((content) => {
    const pageId = nextId++;
    const contentId = nextId++;
    pageObjIds.push(pageId);
    return { pageId, contentId, content };
  });

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>\nendobj\n`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');

  for (const pe of pageEntries) {
    const streamBytes = Buffer.from(pe.content, 'latin1');
    objects.push(
      `${pe.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(
        2
      )}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pe.contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${pe.contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${pe.content}\nendstream\nendobj\n`
    );
  }

  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';
  const parts: Buffer[] = [Buffer.from(header, 'latin1')];
  const offsets: number[] = [0];
  let offset = parts[0].length;

  for (const obj of objects) {
    offsets.push(offset);
    const buf = Buffer.from(obj, 'latin1');
    parts.push(buf);
    offset += buf.length;
  }

  const xrefOffset = offset;
  const xrefLines = ['xref', `0 ${objects.length + 1}`, '0000000000 65535 f '];
  for (let i = 1; i < offsets.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n `);
  }
  const trailer = `${xrefLines.join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(Buffer.from(trailer, 'latin1'));
  return Buffer.concat(parts);
}
