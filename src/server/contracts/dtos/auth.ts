import { z } from 'zod';

export const LoginInputSchema = z
  .object({
    email: z.string().email({ message: 'El correo electrónico no tiene un formato válido' }),
    password: z.string().min(1, { message: 'La contraseña es obligatoria' }).max(256),
  })
  .strict({ message: 'No se permiten campos adicionales en LoginInput' });

export type LoginInput = z.infer<typeof LoginInputSchema>;

export const RoleEnumSchema = z.enum(['ADMIN', 'TEACHER', 'CONTROL_STAFF', 'GUARDIAN']);
export type RoleEnum = z.infer<typeof RoleEnumSchema>;

export const SessionViewSchema = z
  .object({
    accountId: z.string().uuid(),
    roles: z.array(RoleEnumSchema),
    mfaRequired: z.boolean(),
    mfaVerified: z.boolean(),
    expiresAt: z.string().datetime({ offset: true }),
  })
  .strict();

export type SessionView = z.infer<typeof SessionViewSchema>;

export const AckSchema = z
  .object({
    status: z.enum(['OK', 'ACCEPTED']),
    resourceId: z.string().uuid().optional(),
    version: z.number().int().min(1).optional(),
  })
  .strict();

export type Ack = z.infer<typeof AckSchema>;
