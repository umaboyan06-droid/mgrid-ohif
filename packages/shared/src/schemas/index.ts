import { z } from "zod";

export const Role = z.enum(["PATIENT", "DOCTOR", "RADIOLOGIST", "ADMIN"]);
export type Role = z.infer<typeof Role>;

export const StudyStatus = z.enum([
  "CREATED",
  "QUEUED",
  "AI_PROCESSING",
  "AI_COMPLETE",
  "RADIOLOGIST_REVIEW",
  "RADIOLOGIST_ACCEPTED",
  "REPORT_GENERATED",
  "FAILED",
]);

export const AssignmentStatus = z.enum(["PENDING", "ACCEPTED", "REJECTED"]);
export type AssignmentStatus = z.infer<typeof AssignmentStatus>;
export type StudyStatus = z.infer<typeof StudyStatus>;

export const JobStatus = z.enum([
  "PENDING",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "RETRYING",
]);
export type JobStatus = z.infer<typeof JobStatus>;

export const JobType = z.enum([
  "ORTHANC_PUSH",
  "QUEUE_PUBLISH",
  "AI_PROCESS",
  "CALLBACK_PROCESS",
  "RADIOLOGIST_ASSIGN",
]);
export type JobType = z.infer<typeof JobType>;

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  fullName: z.string().min(2),
  role: Role.default("PATIENT"),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const userResponseSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  fullName: z.string(),
  role: Role,
  emailVerified: z.boolean(),
  createdAt: z.string().datetime(),
});
export type UserResponse = z.infer<typeof userResponseSchema>;

export const uploadStudySchema = z.object({
  patientId: z.string().uuid(),
  modality: z.string().min(1).max(10),
  description: z.string().max(500).optional(),
});
export type UploadStudyInput = z.infer<typeof uploadStudySchema>;

export const studyResponseSchema = z.object({
  id: z.string(),
  patientId: z.string(),
  patientName: z.string(),
  uploaderId: z.string(),
  uploaderName: z.string().default(""),
  uploaderRole: Role.default("PATIENT"),
  radiologistId: z.string().nullable(),
  assignedRadiologistName: z.string().nullable().default(null),
  fileObjectKey: z.string(),
  fileName: z.string(),
  fileSize: z.number(),
  modality: z.string(),
  description: z.string().nullable(),
  status: StudyStatus,
  orthancInstanceId: z.string().nullable(),
  orthancSeriesId: z.string().nullable(),
  aiStatus: z.string().nullable(),
  aiFindings: z.any().nullable(),
  aiProcessingStartedAt: z.string().datetime().nullable(),
  aiCompletedAt: z.string().datetime().nullable(),
  radiologistReviewStartedAt: z.string().datetime().nullable(),
  assignmentStatus: AssignmentStatus.nullable().default("PENDING"),
  assignmentAcceptedAt: z.string().datetime().nullable().default(null),
  assignmentRejectedAt: z.string().datetime().nullable().default(null),
  assignmentSource: z.string().nullable().default(null),
  assignmentRequestedAt: z.string().datetime().nullable().default(null),
  assignmentFailureReason: z.string().nullable().default(null),
  reportGeneratedAt: z.string().datetime().nullable(),
  failedReason: z.string().nullable(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type StudyResponse = z.infer<typeof studyResponseSchema>;

export const assignmentResponseSchema = z.object({
  assigned: z.boolean(),
  studyId: z.string(),
  radiologistId: z.string().nullable(),
  radiologistName: z.string().nullable(),
  source: z.string().nullable(),
  reason: z.string().nullable(),
});

export const rejectAssignmentSchema = z.object({
  reason: z.string().optional(),
});
export const reportInputSchema = z.object({
  findings: z.string().min(1).max(50000),
  notes: z.string().max(5000).optional(),
});
export type ReportInput = z.infer<typeof reportInputSchema>;

export const manualAssignSchema = z.object({
  radiologistId: z.string().uuid(),
});
export type ManualAssignInput = z.infer<typeof manualAssignSchema>;
