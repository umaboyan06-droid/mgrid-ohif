import type { Role, StudyStatus, JobStatus, JobType } from "@prisma/client";

export interface UserEntity {
  id: string;
  email: string;
  passwordHash: string;
  fullName: string;
  role: Role;
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StudyEntity {
  id: string;
  patientId: string;
  patientName: string;
  uploaderId: string;
  radiologistId: string | null;
  fileObjectKey: string;
  fileName: string;
  fileSize: number;
  modality: string;
  description: string | null;
  status: StudyStatus;
  orthancInstanceId: string | null;
  orthancSeriesId: string | null;
  aiStatus: string | null;
  aiFindings: unknown;
  aiProcessingStartedAt: Date | null;
  aiCompletedAt: Date | null;
  radiologistReviewStartedAt: Date | null;
  assignmentStatus: "PENDING" | "ACCEPTED" | "REJECTED";
  assignmentAcceptedAt: Date | null;
  assignmentRejectedAt: Date | null;
  assignmentSource: string | null;
  assignmentRequestedAt: Date | null;
  assignmentFailureReason: string | null;
  reportGeneratedAt: Date | null;
  failedReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ReportEntity {
  id: string;
  studyId: string;
  radiologistId: string;
  findings: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface JobEntity {
  id: string;
  studyId: string;
  type: JobType;
  status: JobStatus;
  payload: unknown;
  result: unknown;
  errorMessage: string | null;
  attempts: number;
  maxAttempts: number;
  scheduledAt: Date;
  startedAt: Date | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditLogEntity {
  id: string;
  userId: string | null;
  studyId: string | null;
  action: string;
  metadata: unknown;
  createdAt: Date;
}

export type { NotificationEntity } from "./_notification.entity.js";
