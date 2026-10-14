import { z } from 'zod';

/**
 * DTO para confirmación de ingreso por puerta (RF-GAT-04).
 * Rechaza estrictamente cualquier campo no autorizado (.strict()).
 */
export const GateConfirmInputSchema = z
  .object({
    previewId: z.string().uuid({ message: 'previewId debe ser un UUID válido' }),
  })
  .strict({ message: 'No se permiten campos adicionales en GateConfirmInput' });

export type GateConfirmInput = z.infer<typeof GateConfirmInputSchema>;
