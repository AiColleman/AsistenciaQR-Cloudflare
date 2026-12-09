/** Preserve the synthetic school identity in storage while printing its institution. */
export function cardSchoolName(name?: string): string {
  return !name || name === 'I.E. Demo Cloudflare · Datos Ficticios' || name === 'I.E.P. Maria Parado de Bellido'
    ? 'I.E.P. María Parado de Bellido' : name;
}
