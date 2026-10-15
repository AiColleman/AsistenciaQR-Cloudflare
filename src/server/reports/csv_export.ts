/**
 * Utilidades de exportación CSV y neutralización de fórmulas (RF-REP-03, S6, S7, docs/07, docs/14).
 */

import { AttendanceDetailItem } from '../contracts/dtos/report.js';

/**
 * Caracteres de inicio que activan fórmulas o comandos en hojas de cálculo (Excel, Calc, Sheets).
 */
const FORMULA_START_CHARS = ['=', '+', '-', '@', '\t', '\r'];

/**
 * Neutraliza celdas para prevenir inyección de fórmulas (CSV Injection / Formula Injection).
 * Conforme a S7: "Celda con fórmula no se exporta como instrucción ejecutable".
 * Si el contenido comienza (o tras espacios en blanco iniciales) con '=', '+', '-', '@', '\t' o '\r',
 * se antepone una comilla simple (') que fuerza a los procesadores de hojas de cálculo
 * a tratar la celda como texto literal sin ejecutar comandos.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) {
    return '';
  }

  const str = String(value);
  if (str.length === 0) {
    return '';
  }

  let sanitized = str;

  // Comprobar si el texto (o tras espacios iniciales) inicia con carácter de fórmula
  const trimmed = str.trimStart();
  if (trimmed.length > 0 && FORMULA_START_CHARS.includes(trimmed.charAt(0))) {
    sanitized = `'${sanitized}`;
  }

  // Si contiene comas, comillas dobles, saltos de línea o inicia con comilla de escape, envolver en comillas
  if (
    sanitized.includes(',') ||
    sanitized.includes('"') ||
    sanitized.includes('\n') ||
    sanitized.includes('\r') ||
    sanitized.startsWith("'")
  ) {
    sanitized = `"${sanitized.replace(/"/g, '""')}"`;
  }

  return sanitized;
}

export interface AttendanceCsvOptions {
  schoolName: string;
  period: { from: string; to: string };
  scope: {
    sectionLabel?: string | null;
    studentLabel?: string | null;
    context: string;
  };
  generatedAt: string;
  generatedByName?: string | null;
  records: AttendanceDetailItem[];
}

/**
 * Genera el archivo CSV con encabezados de metadatos, contexto y datos detallados.
 * Conforme a S6: "CSV conserva caracteres, datos y contexto seleccionado".
 * Incluye BOM UTF-8 (\uFEFF) para garantizar compatibilidad con caracteres en español
 * (tildes, eñes, símbolos) en Excel y otras herramientas.
 */
export function generateAttendanceCsv(options: AttendanceCsvOptions): string {
  const lines: string[] = [];

  // Metadatos de contexto
  lines.push(`# REPORTE DE ASISTENCIA ESCOLAR`);
  lines.push(`# Institución: ${options.schoolName}`);
  lines.push(`# Período: ${options.period.from} a ${options.period.to}`);
  lines.push(
    `# Filtros: Sección=${options.scope.sectionLabel || 'TODAS'}, Alumno=${options.scope.studentLabel || 'TODOS'}, Contexto=${options.scope.context}`
  );
  lines.push(`# Generado: ${options.generatedAt} por ${options.generatedByName || 'Sistema'}`);
  lines.push(`# Total registros: ${options.records.length}`);
  lines.push(''); // Separador

  // Encabezados de columnas
  const headers = [
    'Fecha',
    'Código Alumno',
    'Apellidos',
    'Nombres',
    'Estudiante',
    'Sección',
    'Puerta Estado',
    'Puerta Puntualidad',
    'Puerta Registro',
    'Aula Presencia',
    'Aula Puntualidad',
    'Aula Justificación',
    'Aula Registro',
    'Modalidad Aula',
    'Apertura Sesión Por',
    'Cierre Sesión Por',
  ];
  lines.push(headers.map(sanitizeCsvCell).join(','));

  // Registros
  for (const item of options.records) {
    const row = [
      item.schoolDay,
      item.studentCode,
      item.familyNames ?? '',
      item.givenNames ?? '',
      item.studentLabel,
      item.sectionName,
      item.gate?.state ?? item.gateMissingState ?? 'N/A',
      item.gate?.punctuality ?? 'N/A',
      item.gate?.recordedAt ?? 'N/A',
      item.classroom?.presence ?? 'PENDIENTE',
      item.classroom?.punctuality ?? 'N/A',
      item.classroom?.justification ?? 'NINGUNA',
      item.classroom?.recordedAt ?? 'N/A',
      item.classroom?.method ?? 'N/A',
      item.staffSnapshot?.openedByName ?? 'N/A',
      item.staffSnapshot?.closedByName ?? 'N/A',
    ];
    lines.push(row.map(sanitizeCsvCell).join(','));
  }

  // UTF-8 BOM + líneas unidas con CRLF standard de CSV
  return '\uFEFF' + lines.join('\r\n') + '\r\n';
}
