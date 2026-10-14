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

export const InviteInputSchema = z
  .object({
    email: z.string().email({ message: 'El correo electrónico no tiene un formato válido' }),
    roles: z.array(RoleEnumSchema).min(1, { message: 'Debe especificar al menos un rol' }),
    guardianId: z.string().uuid({ message: 'El identificador de apoderado debe ser un UUID válido' }).optional(),
  })
  .strict({ message: 'No se permiten campos adicionales en InviteInput' });

export type InviteInput = z.infer<typeof InviteInputSchema>;

export const InviteAcceptSchema = z
  .object({
    token: z.string().min(32, { message: 'El token debe tener al menos 32 caracteres' }).max(512),
    password: z.string().min(12, { message: 'La contraseña debe tener al menos 12 caracteres' }).max(256),
  })
  .strict({ message: 'No se permiten campos adicionales en InviteAccept' });

export type InviteAccept = z.infer<typeof InviteAcceptSchema>;

export const RecoveryInputSchema = z
  .object({
    email: z.string().email({ message: 'El correo electrónico no tiene un formato válido' }),
  })
  .strict({ message: 'No se permiten campos adicionales en RecoveryInput' });

export type RecoveryInput = z.infer<typeof RecoveryInputSchema>;

export const RecoveryCompleteSchema = z
  .object({
    token: z.string().min(32, { message: 'El token debe tener al menos 32 caracteres' }).max(512),
    newPassword: z.string().min(12, { message: 'La nueva contraseña debe tener al menos 12 caracteres' }).max(256),
  })
  .strict({ message: 'No se permiten campos adicionales en RecoveryComplete' });

export type RecoveryComplete = z.infer<typeof RecoveryCompleteSchema>;

