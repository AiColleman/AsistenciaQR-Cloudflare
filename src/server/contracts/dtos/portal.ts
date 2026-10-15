import { z } from 'zod';
import { StudentSchema, StudentPageSchema, StudentPage } from './student.js';
import { ClassSessionStateSchema, ClassSessionState } from './classroom.js';

export const AttendanceStateSchema = z.enum([
  'ENTRY',
  'PRESENT',
  'ABSENT',
  'EXEMPT',
  'PENDING',
  'PENDING_REVIEW',
  'INVALIDATED',
]);
export type AttendanceState = z.infer<typeof AttendanceStateSchema>;

export const PunctualitySchema = z.enum(['ON_TIME', 'LATE', 'UNDETERMINED']);
export type Punctuality = z.infer<typeof PunctualitySchema>;

export const JustificationStateSchema = z.enum(['NONE', 'PENDING', 'JUSTIFIED', 'REJECTED']);
export type JustificationState = z.infer<typeof JustificationStateSchema>;

export const PortalAttendanceRecordSchema = z
  .object({
    id: z.string().uuid(),
    context: z.enum(['GATE', 'CLASS']),
    studentId: z.string().uuid(),
    schoolDay: z.string(),
    state: AttendanceStateSchema,
    punctuality: PunctualitySchema.nullable().optional(),
    justification: JustificationStateSchema,
    recordedAt: z.string().nullable().optional(),
  })
  .strict();

export type PortalAttendanceRecord = z.infer<typeof PortalAttendanceRecordSchema>;

export const GateMissingStateSchema = z.enum([
  'PENDING',
  'NO_ENTRY',
  'EXEMPT',
  'REQUIRES_REVIEW',
]);
export type GateMissingState = z.infer<typeof GateMissingStateSchema>;


export const DailyHistorySchema = z
  .object({
    studentId: z.string().uuid(),
    studentLabel: z.string(),
    schoolDay: z.string(),
    sectionLabel: z.string(),
    isSchoolDay: z.boolean(),
    gate: PortalAttendanceRecordSchema.nullable(),
    gateMissingState: GateMissingStateSchema.nullable(),
    classroom: PortalAttendanceRecordSchema.nullable(),
    classSessionState: ClassSessionStateSchema.nullable(),
  })
  .strict();

export type DailyHistory = z.infer<typeof DailyHistorySchema>;

export const FamilySummaryQuerySchema = z
  .object({
    startDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha debe ser YYYY-MM-DD')
      .optional(),
    endDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, 'Formato de fecha debe ser YYYY-MM-DD')
      .optional(),
    academicYearId: z.string().uuid().optional(),
  })
  .strict();

export type FamilySummaryQuery = z.infer<typeof FamilySummaryQuerySchema>;

export const PunctualitySummarySchema = z
  .object({
    onTime: z.number().int().nonnegative(),
    late: z.number().int().nonnegative(),
    undetermined: z.number().int().nonnegative(),
    lateRate: z.number().nullable(),
  })
  .strict();

export type PunctualitySummary = z.infer<typeof PunctualitySummarySchema>;

export const ClassroomSummarySchema = z
  .object({
    totalEvaluatedSessions: z.number().int().nonnegative(),
    present: z.number().int().nonnegative(),
    absent: z.number().int().nonnegative(),
    absentJustified: z.number().int().nonnegative(),
    absentUnjustified: z.number().int().nonnegative(),
    exempt: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    attendanceRate: z.number().nullable(),
    coverageRate: z.number().nullable(),
    punctuality: PunctualitySummarySchema,
  })
  .strict();

export type ClassroomSummary = z.infer<typeof ClassroomSummarySchema>;

export const GateSummarySchema = z
  .object({
    totalEvaluatedDays: z.number().int().nonnegative(),
    entries: z.number().int().nonnegative(),
    noEntry: z.number().int().nonnegative(),
    exempt: z.number().int().nonnegative(),
    pending: z.number().int().nonnegative(),
    entryRate: z.number().nullable(),
    punctuality: PunctualitySummarySchema,
  })
  .strict();

export type GateSummary = z.infer<typeof GateSummarySchema>;

export const FamilySummarySchema = z
  .object({
    studentId: z.string().uuid(),
    studentLabel: z.string(),
    sectionLabel: z.string(),
    startDate: z.string(),
    endDate: z.string(),
    classroom: ClassroomSummarySchema,
    gate: GateSummarySchema,
    computedAt: z.string(),
  })
  .strict();

export type FamilySummary = z.infer<typeof FamilySummarySchema>;

