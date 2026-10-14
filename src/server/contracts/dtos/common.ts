import { z } from 'zod';

export const IdempotencyKeyHeaderSchema = z.string().uuid({
  message: 'Idempotency-Key debe ser un UUID v4 válido',
});

export const PaginationCursorQuerySchema = z.object({
  cursor: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
