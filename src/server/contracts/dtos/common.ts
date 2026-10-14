import { z } from 'zod';

export const IdempotencyKeyHeaderSchema = z.string().uuid({
  message: 'Idempotency-Key debe ser un UUID v4 válido',
});

export const PaginationCursorQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const VersionedReasonSchema = z
  .object({
    expectedVersion: z.number().int().min(1, { message: 'expectedVersion debe ser mayor o igual a 1' }),
    reason: z.string().min(10, { message: 'El motivo debe tener al menos 10 caracteres' }).max(1000),
  })
  .strict({ message: 'No se permiten campos adicionales en VersionedReason' });

export type VersionedReason = z.infer<typeof VersionedReasonSchema>;

