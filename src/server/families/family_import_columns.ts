import { GuardianImportFileInputSchema, type GuardianImportColumnMapping, type GuardianImportFileInput } from '../contracts/dtos/guardian.js';
import { ValidationError } from '../contracts/errors.js';
import { parseSpreadsheet } from '../students/spreadsheet_parser.js';

const maxBytes = 5 * 1024 * 1024;
const maxRows = 2500;
const aliases = {
  studentCode: ['codigo_estudiante', 'codigo_alumno', 'student_code', 'codigo', 'cod_estudiante', 'cod_alumno'],
  studentDocument: ['dni_estudiante', 'dni_alumno', 'documento_estudiante', 'documento_alumno', 'student_document', 'num_doc_estudiante'],
  guardianGivenNames: ['nombres_apoderado', 'nombres', 'guardian_given_names', 'given_names'],
  guardianFamilyNames: ['apellidos_apoderado', 'apellidos', 'guardian_family_names', 'family_names'],
  guardianPhone: ['celular', 'telefono', 'celular_apoderado', 'telefono_apoderado', 'phone', 'whatsapp'],
  guardianEmail: ['correo', 'email', 'correo_apoderado', 'email_apoderado', 'correo_electronico'],
  guardianDocument: ['dni_apoderado', 'documento_apoderado', 'guardian_document', 'dni'],
  relationship: ['parentesco', 'vinculo', 'relacion', 'relationship'],
  isPrimaryContact: ['principal', 'contacto_principal', 'is_primary', 'titular'],
  guardianFullName: ['nombre_apoderado', 'apoderado', 'nombre_completo_apoderado', 'guardian_name'],
};

type ImportColumns = Record<keyof typeof aliases, string | null>;

function normalizedHeader(header: string): string {
  return header.trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
}

export function parseGuardianImport(file: GuardianImportFileInput) {
  const input = GuardianImportFileInputSchema.parse(file);
  const base64 = input.fileBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(base64)) {
    throw new ValidationError('El contenido del archivo codificado no es válido.');
  }
  const buffer = Buffer.from(base64, 'base64');
  if (buffer.byteLength === 0) throw new ValidationError('El archivo seleccionado está vacío.');
  if (buffer.byteLength > maxBytes) throw new ValidationError('El archivo supera el tamaño máximo permitido de 5 MB.');

  const sheet = parseSpreadsheet(input.fileName, buffer, { allowPeruvianMobile: true });
  if (sheet.rows.length === 0) throw new ValidationError('El archivo no contiene filas de datos para importar.');
  if (sheet.rows.length > maxRows) {
    throw new ValidationError(`El archivo excede el máximo de ${maxRows} filas por importación.`);
  }
  const headers = sheet.headers.filter(Boolean);
  if (headers.length !== new Set(headers).size) throw new ValidationError('El archivo contiene encabezados repetidos.');
  return { input, sheet: { ...sheet, headers } };
}

export function resolveGuardianImportColumns(
  headers: string[],
  mapping: GuardianImportColumnMapping = {}
): ImportColumns {
  const byAlias = new Map<string, string | null>();
  for (const header of headers) {
    const key = normalizedHeader(header);
    byAlias.set(key, byAlias.has(key) ? null : header);
  }
  const available = new Set(headers);
  const assigned = new Set<string>();
  const entries = Object.entries(aliases).map(([field, fieldAliases]) => {
    const explicit = mapping[field as keyof GuardianImportColumnMapping];
    if (explicit && !available.has(explicit)) {
      throw new ValidationError('Una columna asignada no existe en el archivo.');
    }
    const column = explicit !== undefined
      ? explicit
      : fieldAliases.map((alias) => byAlias.get(alias)).find(Boolean) ?? null;
    if (column && assigned.has(column)) throw new ValidationError('Usa cada columna para un solo campo.');
    if (column) assigned.add(column);
    return [field, column];
  });
  return Object.fromEntries(entries) as ImportColumns;
}
