import { z } from 'zod';

/**
 * DTO para actualización controlada de apoderado (RF-FAM-01).
 * Requiere displayName, expectedVersion >= 1 y reason justificatoria.
 */
export const GuardianPatchSchema = z
  .object({
    displayName: z.string().min(1, { message: 'displayName es obligatorio' }),
    expectedVersion: z
      .number()
      .int({ message: 'expectedVersion debe ser un entero' })
      .min(1, { message: 'expectedVersion debe ser mayor o igual a 1' }),
    reason: z.string().min(1, { message: 'reason de auditoría es obligatoria' }),
  })
  .strict({ message: 'No se permiten campos adicionales en GuardianPatch' });

export type GuardianPatch = z.infer<typeof GuardianPatchSchema>;
