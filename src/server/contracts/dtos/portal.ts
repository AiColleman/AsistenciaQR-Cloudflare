import { z } from 'zod';
import { StudentSchema, StudentPageSchema, StudentPage } from './student.js';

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

export const AttendanceRecordSchema = z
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

export type AttendanceRecord = z.infer<typeof AttendanceRecordSchema>;

export const GateMissingStateSchema = z.enum([
  'PENDING',
  'NO_ENTRY',
  'EXEMPT',
  'REQUIRES_REVIEW',
]);
export type GateMissingState = z.infer<typeof GateMissingStateSchema>;

export const ClassSessionStateSchema = z.enum([
  'PLANNED',
  'OPEN',
  'CLOSING',
  'CLOSED',
]);
export type ClassSessionState = z.infer<typeof ClassSessionStateSchema>;

export const DailyHistorySchema = z
  .object({
    studentId: z.string().uuid(),
    studentLabel: z.string(),
    schoolDay: z.string(),
    sectionLabel: z.string(),
    isSchoolDay: z.boolean(),
    gate: AttendanceRecordSchema.nullable(),
    gateMissingState: GateMissingStateSchema.nullable(),
    classroom: AttendanceRecordSchema.nullable(),
    classSessionState: ClassSessionStateSchema.nullable(),
  })
  .strict();

export type DailyHistory = z.infer<typeof DailyHistorySchema>;
