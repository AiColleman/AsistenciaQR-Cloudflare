import { z } from 'zod';
import { ClassSessionStateSchema, ClassSessionQualityStatusSchema } from './classroom.js';

/**
 * Esquema de filtros para la consulta de supervisión de sesiones y avance (RF-SUP-01, RF-SUP-02).
 */
export const SupervisionFilterSchema = z.object({
  schoolDay: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'schoolDay debe tener formato YYYY-MM-DD')
    .optional(),
  sectionId: z.string().uuid('sectionId debe ser un UUID válido').optional(),
  levelId: z.string().uuid('levelId debe ser un UUID válido').optional(),
  shiftId: z.string().uuid('shiftId debe ser un UUID válido').optional(),
  state: ClassSessionStateSchema.optional(),
  qualityStatus: ClassSessionQualityStatusSchema.optional(),
  cursor: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50).optional(),
}).strict();

export type SupervisionFilter = z.infer<typeof SupervisionFilterSchema>;

/**
 * Métricas agregadas de avance y conteos de la sesión para supervisión.
 */
export const SupervisionCountsSchema = z.object({
  totalRoster: z.number().int().nonnegative(),
  present: z.number().int().nonnegative(),
  absent: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  exempt: z.number().int().nonnegative(),
  gateEntries: z.number().int().nonnegative(),
}).strict();

export type SupervisionCounts = z.infer<typeof SupervisionCountsSchema>;

/**
 * Item enriquecido de sesión para panel de supervisión (RF-SUP-01).
 */
export const SupervisionSessionItemSchema = z.object({
  id: z.string().uuid(),
  schoolId: z.string().uuid(),
  sectionId: z.string().uuid(),
  sectionName: z.string(),
  gradeId: z.string().uuid().optional(),
  gradeName: z.string().optional(),
  levelId: z.string().uuid().optional(),
  levelName: z.string().optional(),
  shiftId: z.string().uuid().optional(),
  shiftName: z.string().optional(),
  schoolDay: z.string(),
  state: ClassSessionStateSchema,
  qualityStatus: ClassSessionQualityStatusSchema,
  ownerId: z.string().uuid().nullable(),
  ownerName: z.string().nullable().optional(),
  ownershipVersion: z.number().int().nonnegative(),
  openedAt: z.string().nullable(),
  closedAt: z.string().nullable(),
  rosterVersion: z.number().int().nonnegative(),
  version: z.number().int().positive(),
  counts: SupervisionCountsSchema,
  pendingCorrectionsCount: z.number().int().nonnegative(),
}).strict();

export type SupervisionSessionItem = z.infer<typeof SupervisionSessionItemSchema>;

/**
 * Paginación del panel de supervisión.
 */
export const SupervisionPageSchema = z.object({
  items: z.array(SupervisionSessionItemSchema),
  nextCursor: z.string().nullable(),
  total: z.number().int().nonnegative(),
}).strict();

export type SupervisionPage = z.infer<typeof SupervisionPageSchema>;
