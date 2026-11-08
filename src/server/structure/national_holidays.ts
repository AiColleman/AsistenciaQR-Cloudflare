/** Verified 2026 national holidays; no regional or compensable non-working days.
 * Sources: https://www.gob.pe/feriados
 * https://elperuano.pe/noticia/291141-semana-santa-2026-en-peru-cuando-sera-el-proximo-fin-de-semana-largo
 */
export const PERU_HOLIDAYS_2026: Readonly<Record<string, string>> = {
  '2026-01-01': 'Año Nuevo', '2026-04-02': 'Jueves Santo', '2026-04-03': 'Viernes Santo',
  '2026-05-01': 'Día del Trabajo', '2026-06-07': 'Batalla de Arica y Día de la Bandera',
  '2026-06-29': 'San Pedro y San Pablo', '2026-07-23': 'Día de la Fuerza Aérea del Perú',
  '2026-07-28': 'Fiestas Patrias', '2026-07-29': 'Fiestas Patrias', '2026-08-06': 'Batalla de Junín',
  '2026-08-30': 'Santa Rosa de Lima', '2026-10-08': 'Combate de Angamos',
  '2026-11-01': 'Día de Todos los Santos', '2026-12-08': 'Inmaculada Concepción',
  '2026-12-09': 'Batalla de Ayacucho', '2026-12-25': 'Navidad',
};
