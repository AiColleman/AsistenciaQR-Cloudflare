import { z } from 'zod';

/**
 * DTO para cierre de sesión diaria en aula (RF-CLA-09).
 * Requiere closePreviewId y expectedVersion >= 1.
 * Rechaza estrictamente listas libres de ausentes o campos adicionales.
 */
export const CloseInputSchema = z
  .object({
    closePreviewId: z.string().uuid({ message: 'closePreviewId debe ser un UUID válido' }),
    expectedVersion: z
      .number()
      .int({ message: 'expectedVersion debe ser un entero' })
      .min(1, { message: 'expectedVersion debe ser mayor o igual a 1' }),
  })
  .strict({ message: 'No se permiten campos adicionales en CloseInput' });

export type CloseInput = z.infer<typeof CloseInputSchema>;
