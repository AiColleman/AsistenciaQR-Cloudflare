import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { lstat, mkdir, readFile, realpath, rename, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { ConflictError, NotFoundError } from '../contracts/errors.js';
import type {
  BatchPrintDownloadInfo,
  PdfBatchGeneratorParams,
  PdfCardArtifact,
  PdfCardGenerator,
  PdfCardGeneratorParams,
} from './credential_service.js';
import { encodeQrMatrix } from './qr_matrix.js';

const UUID_PART = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const UUID_RE = new RegExp(`^${UUID_PART}$`, 'i');
const ARTIFACT_PATH_RE = new RegExp(
  `^\\/storage\\/schools\\/(${UUID_PART})\\/(cards|batches)\\/(${UUID_PART})\\.pdf$`,
  'i'
);
const CR80_WIDTH = 242.65;
const CR80_HEIGHT = 153.01;
const CARD_PREVIEW_WIDTH = 300;
const CARD_PREVIEW_HEIGHT = 210;
const QR_BOX_SIZE = 78;
const PREVIEW_QR_PADDING = 4;
const QR_INK = '0.106 0.082 0.141 rg';

function pdfEscape(text: string): string {
  // Normalize accented Spanish characters to WinAnsi / safe ASCII-latin1 for Helvetica standard Type1 font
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

function truncateText(text: string, maxLen: number): string {
  const s = String(text || '').trim();
  return s.length > maxLen ? `${s.slice(0, maxLen - 1)}.` : s;
}

function fitStudentName(name: string, width: number): { fontSize: number; lines: string[] } {
  const text = name.normalize('NFC').trim().replace(/\s+/gu, ' ');
  for (let fontSize = 10.5; fontSize >= 3; fontSize -= 0.5) {
    // One em per character bounds the width of the Helvetica-Bold glyphs used here.
    const tail = Math.floor(width / fontSize) - 1;
    const lines = text.match(new RegExp(`\\S.{0,${tail}}(?= |$)|\\S.{0,${tail}}`, 'gu')) ?? [];
    if (lines.length * (fontSize + 1.5) <= 48) return { lines, fontSize };
  }
  throw new ConflictError('El nombre completo no cabe en el carnet. Revisa la ficha del estudiante.');
}

function readStoredCardQr(pdf: Buffer): boolean[][] {
  const unsupported = new ConflictError('Un carnet vigente no dispone de un PDF con QR apto para imprenta.');
  const file = pdf.toString('latin1');
  // Individual artifacts from the card generator contain one uncompressed content object.
  const page = /\n5 0 obj\n<< \/Type \/Page \/Parent 2 0 R \/MediaBox \[0 0 300\.00 210\.00\] [^\n]+ \/Contents 6 0 R >>\nendobj\n6 0 obj\n<< \/Length (\d+) >>\nstream\n/.exec(file);
  if (!page || !file.includes('/Kids [5 0 R] /Count 1 >>')) throw unsupported;
  const start = page.index + page[0].length;
  const end = start + Number(page[1]);
  if (!file.startsWith('\nendstream\nendobj\n', end)) throw unsupported;
  const commands = file.slice(start, end).split('\n');
  const ink = commands.indexOf(QR_INK);
  const footer = commands.indexOf('0.949 0.808 0.733 rg', ink + 1);
  if (ink < 0 || footer <= ink + 1) throw unsupported;

  const boxes = commands.slice(ink + 1, footer).map((command) => {
    if (!/^(?:\d+\.\d{2} ){4}re f$/.test(command)) throw unsupported;
    return command.split(' ').slice(0, 4).map(Number);
  });
  const symbolSize = QR_BOX_SIZE - 2 * PREVIEW_QR_PADDING;
  const side = Math.round(symbolSize / boxes[0][2]);
  if (side < 21 || side > 177 || (side - 21) % 4 !== 0) throw unsupported;
  const cellSize = symbolSize / side;
  const left = (CARD_PREVIEW_WIDTH - CR80_WIDTH) / 2 + CR80_WIDTH - QR_BOX_SIZE - 11 + PREVIEW_QR_PADDING;
  const top = (CARD_PREVIEW_HEIGHT - CR80_HEIGHT) / 2 + 24 + PREVIEW_QR_PADDING + symbolSize - cellSize;
  const matrix = Array.from({ length: side }, () => Array<boolean>(side).fill(false));
  for (const [x, y, width, height] of boxes) {
    const col = Math.round((x - left) / cellSize);
    const row = Math.round((top - y) / cellSize);
    if (row < 0 || row >= side || col < 0 || col >= side || matrix[row][col]
      || Math.abs(x - left - col * cellSize) > 0.02 || Math.abs(top - y - row * cellSize) > 0.02
      || Math.abs(width - cellSize) > 0.01 || Math.abs(height - cellSize) > 0.01) throw unsupported;
    matrix[row][col] = true;
  }
  if (!matrix[0][0] || !matrix[0][side - 1] || !matrix[side - 1][0]) throw unsupported;
  return matrix;
}

function renderCardStream(
  x: number,
  y: number,
  w: number,
  h: number,
  card: {
    schoolName: string;
    academicYearName: string;
    studentName: string;
    studentCode: string;
    groupLabel: string;
    shiftLabel: string;
    version: number;
    token?: string;
    credentialId: string;
  },
  printQr?: boolean[][]
): string {
  const cmds: string[] = [];
  // Card background (warm ivory #FFFBF7) + border (#D8C6B8)
  cmds.push('q');
  cmds.push('0.996 0.984 0.969 rg');
  cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re f`);
  cmds.push('0.82 0.75 0.69 RG 0.7 w');
  cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)} re S`);

  // Burgundy institutional header (#7A243A)
  const headerH = 34;
  cmds.push('0.478 0.141 0.227 rg');
  cmds.push(`${x.toFixed(2)} ${(y + h - headerH).toFixed(2)} ${w.toFixed(2)} ${headerH.toFixed(2)} re f`);
  // Gold/peach accent line (#E8B49A)
  cmds.push('0.910 0.706 0.604 rg');
  cmds.push(`${x.toFixed(2)} ${(y + h - headerH - 2).toFixed(2)} ${w.toFixed(2)} 2.00 re f`);

  // Footer strip (#2A181D)
  const footerH = 14;
  cmds.push('0.165 0.094 0.114 rg');
  cmds.push(`${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${footerH.toFixed(2)} re f`);

  // Header text
  cmds.push('1 0.969 0.945 rg');
  cmds.push(`BT /F2 9.5 Tf ${(x + 12).toFixed(2)} ${(y + h - 16).toFixed(2)} Td (${pdfEscape(truncateText(card.schoolName, 36))}) Tj ET`);
  cmds.push('0.949 0.808 0.733 rg');
  cmds.push(
    `BT /F1 6.5 Tf ${(x + 12).toFixed(2)} ${(y + h - 27).toFixed(2)} Td (${pdfEscape(
      `CARNET ESTUDIANTIL OFICIAL - ${card.academicYearName || '2026'}`
    )}) Tj ET`
  );

  // Shift badge top-right
  cmds.push('0.96 0.85 0.78 rg');
  cmds.push(
    `BT /F2 6.5 Tf ${(x + w - 76).toFixed(2)} ${(y + h - 20).toFixed(2)} Td (${pdfEscape(
      truncateText(card.shiftLabel.toUpperCase(), 18)
    )}) Tj ET`
  );

  // Left identity area
  const textX = x + 12;
  cmds.push('0.478 0.141 0.227 rg');
  cmds.push(`BT /F2 6 Tf ${textX.toFixed(2)} ${(y + h - 49).toFixed(2)} Td (ESTUDIANTE) Tj ET`);
  cmds.push('0.173 0.137 0.125 rg');
  if (printQr) {
    const { fontSize, lines } = fitStudentName(card.studentName, w - QR_BOX_SIZE - 31);
    lines.forEach((line, index) => {
      const lineY = y + h - 62 - index * (fontSize + 1.5);
      cmds.push(`BT /F2 ${fontSize} Tf ${textX.toFixed(2)} ${lineY.toFixed(2)} Td (${pdfEscape(line)}) Tj ET`);
    });
    cmds.push('0.478 0.141 0.227 rg');
    cmds.push(`BT /F1 7.5 Tf ${textX.toFixed(2)} ${(y + 33).toFixed(2)} Td (${pdfEscape(truncateText(card.groupLabel, 30))}) Tj ET`);
    cmds.push('0.173 0.137 0.125 rg');
    cmds.push(`BT /F2 7.5 Tf ${textX.toFixed(2)} ${(y + 22).toFixed(2)} Td (${pdfEscape(card.studentCode)}) Tj ET`);
  } else {
    cmds.push(
      `BT /F2 10.5 Tf ${textX.toFixed(2)} ${(y + h - 62).toFixed(2)} Td (${pdfEscape(
        truncateText(card.studentName, 26)
      )}) Tj ET`
    );
    cmds.push('0.478 0.141 0.227 rg');
    cmds.push(
      `BT /F1 7.5 Tf ${textX.toFixed(2)} ${(y + h - 75).toFixed(2)} Td (${pdfEscape(
        truncateText(card.groupLabel, 30)
      )}) Tj ET`
    );

    // Code and version
    cmds.push('0.44 0.37 0.34 rg');
    cmds.push(`BT /F1 6 Tf ${textX.toFixed(2)} ${(y + h - 92).toFixed(2)} Td (CODIGO) Tj ET`);
    cmds.push(`BT /F1 6 Tf ${(textX + 86).toFixed(2)} ${(y + h - 92).toFixed(2)} Td (VERSION) Tj ET`);
    cmds.push('0.173 0.137 0.125 rg');
    cmds.push(
      `BT /F2 8.5 Tf ${textX.toFixed(2)} ${(y + h - 103).toFixed(2)} Td (${pdfEscape(
        truncateText(card.studentCode, 20)
      )}) Tj ET`
    );
    cmds.push(
      `BT /F2 8.5 Tf ${(textX + 86).toFixed(2)} ${(y + h - 103).toFixed(2)} Td (${pdfEscape(`v${card.version || 1}`)}) Tj ET`
    );

    // Dual validity box
    cmds.push('0.96 0.93 0.90 rg');
    cmds.push(`${textX.toFixed(2)} ${(y + 22).toFixed(2)} 132.00 22.00 re f`);
    cmds.push('0.18 0.39 0.27 rg');
    cmds.push(`BT /F1 6 Tf ${(textX + 5).toFixed(2)} ${(y + 34).toFixed(2)} Td (+ Control de ingreso en puerta) Tj ET`);
    cmds.push(`BT /F1 6 Tf ${(textX + 5).toFixed(2)} ${(y + 26).toFixed(2)} Td (+ Asistencia diaria en aula) Tj ET`);
  }

  // Right QR area (real scannable QR matrix if opaque token available, else verified-card badge)
  const qrBoxSize = QR_BOX_SIZE;
  const qrX = x + w - qrBoxSize - 11;
  const qrY = y + 24;
  cmds.push('1 1 1 rg');
  cmds.push(`${qrX.toFixed(2)} ${qrY.toFixed(2)} ${qrBoxSize.toFixed(2)} ${qrBoxSize.toFixed(2)} re f`);
  cmds.push('0.85 0.80 0.76 RG 0.6 w');
  cmds.push(`${qrX.toFixed(2)} ${qrY.toFixed(2)} ${qrBoxSize.toFixed(2)} ${qrBoxSize.toFixed(2)} re S`);

  const matrix = printQr ?? (card.token ? encodeQrMatrix(card.token) : null);
  if (matrix) {
    const quiet = printQr ? 4 * qrBoxSize / (matrix.length + 8) : PREVIEW_QR_PADDING;
    const modSize = (qrBoxSize - quiet * 2) / matrix.length;
    cmds.push(QR_INK);
    for (let r = 0; r < matrix.length; r++) {
      for (let c = 0; c < matrix.length; c++) {
        if (!matrix[r][c]) continue;
        const mx = qrX + quiet + c * modSize;
        const my = qrY + qrBoxSize - quiet - (r + 1) * modSize;
        cmds.push(`${mx.toFixed(2)} ${my.toFixed(2)} ${modSize.toFixed(2)} ${modSize.toFixed(2)} re f`);
      }
    }
  } else {
    // Reused active credential inside section batch: raw token is never persisted in DB (ADR-05)
    cmds.push('0.478 0.141 0.227 rg');
    cmds.push(`BT /F2 6.5 Tf ${(qrX + 9).toFixed(2)} ${(qrY + 46).toFixed(2)} Td (CARNET VIGENTE) Tj ET`);
    cmds.push('0.44 0.37 0.34 rg');
    cmds.push(`BT /F1 5.5 Tf ${(qrX + 8).toFixed(2)} ${(qrY + 35).toFixed(2)} Td (Sin rotar token QR) Tj ET`);
    cmds.push(`BT /F1 5.2 Tf ${(qrX + 8).toFixed(2)} ${(qrY + 24).toFixed(2)} Td (Imprimir PDF individual) Tj ET`);
  }

  // Footer text
  cmds.push('0.949 0.808 0.733 rg');
  cmds.push(
    `BT /F1 5.5 Tf ${(x + 12).toFixed(2)} ${(y + 4.5).toFixed(2)} Td (${pdfEscape(
      `CREDENCIAL INSTITUCIONAL · ID ${card.credentialId.slice(0, 8).toUpperCase()} · V${card.version || 1}`
    )}) Tj ET`
  );
  cmds.push('Q');
  return cmds.join('\n');
}

export async function renderBatchPrintPdf(
  batch: BatchPrintDownloadInfo,
  readCard: (artifactPath: string, checksum: string) => Promise<Buffer>
): Promise<Buffer> {
  const pages = [];
  for (const card of batch.cards) {
    const matrix = readStoredCardQr(await readCard(card.artifactPath, card.checksum));
    const content = renderCardStream(0, 0, CR80_WIDTH, CR80_HEIGHT, {
      schoolName: batch.schoolName,
      academicYearName: batch.academicYearName,
      shiftLabel: batch.shiftLabel,
      groupLabel: batch.groupLabel,
      studentName: card.studentName,
      studentCode: card.studentCode,
      credentialId: card.credentialId,
      version: card.version,
    }, matrix);
    pages.push({ width: CR80_WIDTH, height: CR80_HEIGHT, content });
  }
  return assemblePdf(pages);
}

function assemblePdf(pages: Array<{ width: number; height: number; content: string }>): Buffer {
  // Objects: 1=Catalog, 2=Pages, 3=Font Helvetica, 4=Font Helvetica-Bold, then per page (Page, Content)
  const objects: string[] = [];
  const pageObjIds: number[] = [];
  let nextObjId = 5;

  const pageBlocks: Array<{ pageId: number; contentId: number; width: number; height: number; content: string }> = [];
  for (const p of pages) {
    const pageId = nextObjId++;
    const contentId = nextObjId++;
    pageObjIds.push(pageId);
    pageBlocks.push({ pageId, contentId, ...p });
  }

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  objects.push(
    `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>\nendobj\n`
  );
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n');
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n');

  for (const pb of pageBlocks) {
    const streamBytes = Buffer.from(pb.content, 'latin1');
    objects.push(
      `${pb.pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pb.width.toFixed(2)} ${pb.height.toFixed(
        2
      )}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${pb.contentId} 0 R >>\nendobj\n`
    );
    objects.push(
      `${pb.contentId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${pb.content}\nendstream\nendobj\n`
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
  const xrefLines = [`xref`, `0 ${objects.length + 1}`, `0000000000 65535 f `];
  for (let i = 1; i < offsets.length; i++) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n `);
  }
  const trailer = `${xrefLines.join('\n')}\ntrailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  parts.push(Buffer.from(trailer, 'latin1'));
  return Buffer.concat(parts);
}

export class FileSystemPdfCardStorage implements PdfCardGenerator {
  private readonly rootDir: string;

  constructor(rootDir?: string) {
    this.rootDir = path.resolve(
      rootDir || process.env.CREDENTIAL_STORAGE_DIR || path.join(process.cwd(), '.private-storage', 'credentials')
    );
  }

  private resolveSafePath(schoolId: string, artifactPath: string): string {
    if (!UUID_RE.test(schoolId)) {
      throw new NotFoundError('Artefacto PDF no encontrado.');
    }
    const match = ARTIFACT_PATH_RE.exec(artifactPath);
    if (!match || match[1].toLowerCase() !== schoolId.toLowerCase()) {
      throw new NotFoundError('Artefacto PDF no encontrado.');
    }
    const [, matchedSchool, kind, fileUuid] = match;
    const schoolDir = path.resolve(this.rootDir, 'schools', matchedSchool);
    const target = path.resolve(schoolDir, kind, `${fileUuid}.pdf`);
    if (!target.startsWith(schoolDir + path.sep)) {
      throw new NotFoundError('Artefacto PDF no encontrado.');
    }
    return target;
  }

  private async writeAtomic(targetPath: string, bytes: Buffer): Promise<void> {
    await mkdir(path.dirname(targetPath), { recursive: true });
    const tmpPath = `${targetPath}.${process.pid}.${randomUUID()}.tmp`;
    try {
      await writeFile(tmpPath, bytes, { mode: 0o600, flag: 'wx' });
      await rename(tmpPath, targetPath);
    } catch (err) {
      await unlink(tmpPath).catch(() => {});
      throw err;
    }
  }

  async generateCardPdf(params: PdfCardGeneratorParams): Promise<PdfCardArtifact> {
    const artifactPath = `/storage/schools/${params.schoolId}/cards/${params.credentialId}.pdf`;
    const target = this.resolveSafePath(params.schoolId, artifactPath);

    // Single CR-80 card (242.65 x 153.01 pt) centered on a clean printable sheet with subtle cut frame
    const pageW = CARD_PREVIEW_WIDTH;
    const pageH = CARD_PREVIEW_HEIGHT;
    const cardW = CR80_WIDTH;
    const cardH = CR80_HEIGHT;
    const content = renderCardStream((pageW - cardW) / 2, (pageH - cardH) / 2, cardW, cardH, {
      schoolName: params.schoolName || 'I.E.P. Maria Parado de Bellido',
      academicYearName: params.academicYearName || '2026',
      studentName: params.studentName || `Estudiante ${params.studentId.slice(0, 8)}`,
      studentCode: params.studentCode || params.studentId.slice(0, 12).toUpperCase(),
      groupLabel: params.groupLabel || 'Credencial escolar',
      shiftLabel: params.shiftLabel || 'Vigente',
      version: params.version || 1,
      token: params.token,
      credentialId: params.credentialId,
    });

    const bytes = assemblePdf([{ width: pageW, height: pageH, content }]);
    const checksum = createHash('sha256').update(bytes).digest('hex');
    await this.writeAtomic(target, bytes);
    return { artifactPath, checksum };
  }

  async generateBatchPdf(params: PdfBatchGeneratorParams): Promise<PdfCardArtifact> {
    const artifactPath = `/storage/schools/${params.schoolId}/batches/${params.batchId}.pdf`;
    const target = this.resolveSafePath(params.schoolId, artifactPath);

    // A4 portrait sheet (595.28 x 841.89 pt), 2 columns x 4 rows of CR-80 cards per page
    const pageW = 595.28;
    const pageH = 841.89;
    const cardW = CR80_WIDTH;
    const cardH = CR80_HEIGHT;
    const marginX = 42;
    const gapX = 25;
    const gapY = 20;
    const topStartY = pageH - 72;

    const perPage = 8;
    const pages: Array<{ width: number; height: number; content: string }> = [];
    const totalPages = Math.max(1, Math.ceil(params.items.length / perPage));

    for (let pageIdx = 0; pageIdx < totalPages; pageIdx++) {
      const slice = params.items.slice(pageIdx * perPage, (pageIdx + 1) * perPage);
      const chunks: string[] = [];
      chunks.push('0.478 0.141 0.227 rg');
      chunks.push(
        `BT /F2 11 Tf ${marginX.toFixed(2)} ${(pageH - 36).toFixed(2)} Td (${pdfEscape(
          `Lote de carnets · ${params.sectionLabel || 'Seccion'} (${params.items.length} estudiantes)`
        )}) Tj ET`
      );
      chunks.push('0.44 0.37 0.34 rg');
      chunks.push(
        `BT /F1 8 Tf ${marginX.toFixed(2)} ${(pageH - 50).toFixed(2)} Td (${pdfEscape(
          `Hoja ${pageIdx + 1} de ${totalPages} · Formato CR-80 listo para impresion`
        )}) Tj ET`
      );

      for (let i = 0; i < slice.length; i++) {
        const item = slice[i];
        const col = i % 2;
        const row = Math.floor(i / 2);
        const cx = marginX + col * (cardW + gapX);
        const cy = topStartY - (row + 1) * cardH - row * gapY;
        chunks.push(
          renderCardStream(cx, cy, cardW, cardH, {
            schoolName: params.schoolName || 'I.E.P. Maria Parado de Bellido',
            academicYearName: params.academicYearName || '2026',
            studentName: item.studentName || `Estudiante ${item.studentId.slice(0, 8)}`,
            studentCode: item.studentCode || item.studentId.slice(0, 12).toUpperCase(),
            groupLabel: item.groupLabel || params.sectionLabel || 'Seccion',
            shiftLabel: item.shiftLabel || 'Vigente',
            version: item.version || 1,
            token: item.token,
            credentialId: item.credentialId,
          })
        );
      }
      pages.push({ width: pageW, height: pageH, content: chunks.join('\n') });
    }

    const bytes = assemblePdf(pages);
    const checksum = createHash('sha256').update(bytes).digest('hex');
    await this.writeAtomic(target, bytes);
    return { artifactPath, checksum };
  }

  async readPdfArtifact(schoolId: string, artifactPath: string, expectedChecksum: string): Promise<Buffer> {
    if (!/^[a-f0-9]{64}$/i.test(expectedChecksum)) {
      throw new NotFoundError('Artefacto PDF no disponible o íntegro.');
    }
    const target = this.resolveSafePath(schoolId, artifactPath);
    let bytes: Buffer;
    try {
      const stat = await lstat(target);
      if (stat.isSymbolicLink() || !stat.isFile()) {
        throw new NotFoundError('Artefacto PDF no disponible.');
      }
      const [realRoot, realTarget] = await Promise.all([realpath(this.rootDir), realpath(target)]);
      if (!realTarget.startsWith(realRoot + path.sep)) {
        throw new NotFoundError('Artefacto PDF no disponible.');
      }
      bytes = await readFile(realTarget);
    } catch (err) {
      if (err instanceof NotFoundError) throw err;
      throw new NotFoundError('El archivo PDF del carnet no está disponible en el almacenamiento privado.');
    }
    const actual = Buffer.from(createHash('sha256').update(bytes).digest('hex'), 'utf8');
    const expected = Buffer.from(expectedChecksum.toLowerCase(), 'utf8');
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) {
      throw new NotFoundError('El archivo PDF no superó la verificación de integridad.');
    }
    return bytes;
  }
}
