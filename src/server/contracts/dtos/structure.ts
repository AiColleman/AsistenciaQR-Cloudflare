import { z } from 'zod';

export const SchoolConfigSchema = z
  .object({
    name: z.string().min(1).max(150),
    timezone: z.literal('America/Lima'),
    supportContact: z.string().max(250),
    version: z.number().int().min(1),
  })
  .strict();

export type SchoolConfig = z.infer<typeof SchoolConfigSchema>;

export const SchoolConfigInputSchema = z
  .object({
    name: z.string().min(1, { message: 'El nombre es obligatorio' }).max(150),
    supportContact: z.string().max(250, { message: 'El contacto de soporte no puede exceder 250 caracteres' }),
    expectedVersion: z.number().int().min(1, { message: 'expectedVersion debe ser un entero >= 1' }),
    reason: z.string().min(10, { message: 'El motivo debe tener al menos 10 caracteres' }).max(1000),
  })
  .strict({ message: 'No se permiten campos adicionales en SchoolConfigInput' });

export type SchoolConfigInput = z.infer<typeof SchoolConfigInputSchema>;

export const YearStatusEnumSchema = z.enum(['DRAFT', 'OPEN', 'ACTIVE', 'INACTIVE', 'CLOSED']);
export type YearStatusEnum = z.infer<typeof YearStatusEnumSchema>;

export const YearInputSchema = z
  .object({
    name: z.string().min(1, { message: 'El nombre del año es obligatorio' }).max(50),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'startDate debe tener formato YYYY-MM-DD' }),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'endDate debe tener formato YYYY-MM-DD' }),
  })
  .strict({ message: 'No se permiten campos adicionales en YearInput' })
  .refine((data) => data.startDate < data.endDate, {
    message: 'startDate debe ser anterior a endDate',
    path: ['endDate'],
  });

export type YearInput = z.infer<typeof YearInputSchema>;

export const YearSchema = z
  .object({
    id: z.string().uuid(),
    name: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    status: YearStatusEnumSchema,
    version: z.number().int().min(1),
  })
  .strict();

export type Year = z.infer<typeof YearSchema>;

export const YearPatchSchema = z
  .object({
    name: z.string().min(1).max(50).optional(),
    startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    status: YearStatusEnumSchema.optional(),
    expectedVersion: z.number().int().min(1),
    reason: z.string().min(10).max(1000),
  })
  .strict()
  .refine(
    (data) => {
      if (data.startDate && data.endDate) {
        return data.startDate < data.endDate;
      }
      return true;
    },
    { message: 'startDate debe ser anterior a endDate', path: ['endDate'] }
  );

export type YearPatch = z.infer<typeof YearPatchSchema>;

export const YearPageSchema = z
  .object({
    items: z.array(YearSchema),
    nextCursor: z.string().nullable(),
  })
  .strict();

export type YearPage = z.infer<typeof YearPageSchema>;

export const StructureKindEnumSchema = z.enum([
  'LEVEL',
  'GRADE',
  'SHIFT',
  'SECTION',
  'ROOM',
  'GATE_POINT',
]);

export type StructureKindEnum = z.infer<typeof StructureKindEnumSchema>;

export const StructureInputSchema = z
  .object({
    kind: StructureKindEnumSchema,
    name: z.string().min(1, { message: 'El nombre es obligatorio' }).max(100),
    academicYearId: z.string().uuid().optional(),
    levelId: z.string().uuid().optional(),
    gradeId: z.string().uuid().optional(),
    shiftId: z.string().uuid().optional(),
    code: z.string().max(50).optional(),
  })
  .strict({ message: 'No se permiten campos adicionales en StructureInput' });

export type StructureInput = z.infer<typeof StructureInputSchema>;

export const StructureItemSchema = z
  .object({
    id: z.string().uuid(),
    kind: StructureKindEnumSchema,
    name: z.string(),
    parentId: z.string().uuid().nullable(),
    code: z.string().optional(),
    active: z.boolean().optional(),
    version: z.number().int().min(1),
  })
  .strict();

export type StructureItem = z.infer<typeof StructureItemSchema>;

export const StructurePatchSchema = z
  .object({
    name: z.string().min(1).max(100).optional(),
    active: z.boolean().optional(),
    expectedVersion: z.number().int().min(1),
    reason: z.string().min(10).max(1000),
  })
  .strict({ message: 'No se permiten campos adicionales en StructurePatch' });

export type StructurePatch = z.infer<typeof StructurePatchSchema>;

export const StructureItemPageSchema = z
  .object({
    items: z.array(StructureItemSchema),
    nextCursor: z.string().nullable(),
  })
  .strict();

export type StructureItemPage = z.infer<typeof StructureItemPageSchema>;

export const RoomAssignmentInputSchema = z
  .object({
    sectionId: z.string().uuid({ message: 'sectionId debe ser un UUID válido' }),
    roomId: z.string().uuid({ message: 'roomId debe ser un UUID válido' }),
    shiftId: z.string().uuid({ message: 'shiftId debe ser un UUID válido' }),
    validFrom: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'validFrom debe tener formato YYYY-MM-DD' }),
    validTo: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, { message: 'validTo debe tener formato YYYY-MM-DD' })
      .nullable(),
  })
  .strict({ message: 'No se permiten campos adicionales en RoomAssignmentInput' })
  .refine(
    (data) => {
      if (data.validTo) {
        return data.validFrom <= data.validTo;
      }
      return true;
    },
    { message: 'validFrom no puede ser posterior a validTo', path: ['validTo'] }
  );

export type RoomAssignmentInput = z.infer<typeof RoomAssignmentInputSchema>;

export const RoomAssignmentSchema = z
  .object({
    id: z.string().uuid(),
    sectionId: z.string().uuid(),
    roomId: z.string().uuid(),
    shiftId: z.string().uuid(),
    validFrom: z.string(),
    validTo: z.string().nullable(),
    version: z.number().int().min(1),
  })
  .strict();

export type RoomAssignment = z.infer<typeof RoomAssignmentSchema>;

