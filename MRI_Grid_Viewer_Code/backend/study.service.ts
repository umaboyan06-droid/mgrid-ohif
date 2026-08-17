import type { StudyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import type { AuditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import type { JobRepository } from "../../infrastructure/database/repositories/job.repository.js";
import type { UserRepository } from "../../infrastructure/database/repositories/user.repository.js";
import type { FileStoragePort } from "../../application/ports/file-storage.port.js";
import type { DicomStorePort } from "../../application/ports/dicom-store.port.js";
import type { AiPublisherPort } from "../../application/ports/ai-publisher.port.js";
import type { StudyEntity, UserEntity } from "../../domain/entities/index.js";
import { BadRequestError, ForbiddenError, NotFoundError, InternalError } from "../../domain/errors/app-errors.js";
import { logger } from "../../shared/logger.js";
import { env } from "../../config/env.js";

export interface UploadStudyCommand {
  patientId: string;
  patientName: string;
  uploaderId: string;
  uploaderRole: string;
  modality: string;
  description?: string | null;
  file: { path: string; originalName: string; mimetype: string; size: number };
}

export interface UploadStudyResult {
  study: StudyEntity;
  orthancInstanceId: string;
  orthancSeriesId: string;
  queued: boolean;
}

export class StudyService {
  constructor(
    private readonly studies: StudyRepository,
    private readonly jobs: JobRepository,
    private readonly auditLogs: AuditLogRepository,
    private readonly users: UserRepository,
    private readonly fileStorage: FileStoragePort,
    private readonly dicomStore: DicomStorePort,
    private readonly aiPublisher: AiPublisherPort,
  ) {}

  async upload(command: UploadStudyCommand): Promise<UploadStudyResult> {
    this.assertCanUploadForPatient(command.uploaderRole, command.uploaderId, command.patientId);

    const storageResult = await this.fileStorage.store(command.file);

    const study = await this.studies.create({
      patientId: command.patientId,
      patientName: command.patientName,
      uploaderId: command.uploaderId,
      radiologistId: null,
      fileObjectKey: storageResult.key,
      fileName: command.file.originalName,
      fileSize: storageResult.size,
      modality: command.modality.toUpperCase(),
      description: command.description ?? null,
      orthancInstanceId: null,
      orthancSeriesId: null,
      aiStatus: null,
      aiFindings: null,
      aiProcessingStartedAt: null,
      aiCompletedAt: null,
      radiologistReviewStartedAt: null,
      assignmentSource: null,
      assignmentRequestedAt: null,
      assignmentFailureReason: null,
      assignmentStatus: "PENDING",
      assignmentAcceptedAt: null,
      assignmentRejectedAt: null,
      reportGeneratedAt: null,
      failedReason: null,
    });

    const job = await this.jobs.create({
      studyId: study.id,
      type: "ORTHANC_PUSH",
      payload: { fileObjectKey: storageResult.key, fileName: command.file.originalName },
      result: null,
      errorMessage: null,
      maxAttempts: 3,
      startedAt: null,
      completedAt: null,
    });

    try {
      await this.jobs.updateStatus(job.id, "RUNNING", { startedAt: new Date() });

      const dicomResult = await this.dicomStore.push(storageResult.key, study.id);

      await this.studies.updateStatus(study.id, "QUEUED", {
        orthancInstanceId: dicomResult.instanceId,
        orthancSeriesId: dicomResult.seriesId,
      });

      await this.aiPublisher.publish({
        studyId: study.id,
        patientId: command.patientId,
        patientName: command.patientName,
        modality: command.modality.toUpperCase(),
        fileObjectKey: storageResult.key,
        orthancInstanceId: dicomResult.instanceId,
        orthancSeriesId: dicomResult.seriesId,
        orthancStudyId: dicomResult.studyId,
        callbackUrl: `${env.CALLBACK_BASE_URL}/ai/${study.id}`,
      });

      await this.jobs.updateStatus(job.id, "COMPLETED", { completedAt: new Date(), result: { dicomResult } as never });

      await this.auditLogs.create({
        userId: command.uploaderId,
        studyId: study.id,
        action: "STUDY_UPLOADED",
        metadata: {
          fileName: command.file.originalName,
          fileSize: storageResult.size,
          modality: command.modality.toUpperCase(),
          orthancInstanceId: dicomResult.instanceId,
        },
      });

      logger.info(
        { studyId: study.id, instanceId: dicomResult.instanceId, seriesId: dicomResult.seriesId },
        "DICOM study uploaded and queued for AI processing",
      );

      return {
        study: { ...study, orthancInstanceId: dicomResult.instanceId, orthancSeriesId: dicomResult.seriesId, status: "QUEUED" },
        orthancInstanceId: dicomResult.instanceId,
        orthancSeriesId: dicomResult.seriesId,
        queued: true,
      };
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      await this.studies.updateStatus(study.id, "FAILED", { failedReason: reason });
      await this.jobs.updateStatus(job.id, "FAILED", { errorMessage: reason, completedAt: new Date() });
      logger.error({ studyId: study.id, error: reason }, "Study upload pipeline failed");
      throw new InternalError(`Upload pipeline failed: ${reason}`);
    }
  }

  async getPatientForUploader(uploaderId: string, uploaderRole: string, patientId: string): Promise<UserEntity> {
    if (uploaderRole === "PATIENT" && uploaderId !== patientId) {
      throw new ForbiddenError("Patients can only upload studies for themselves");
    }

    const patient = await this.users.findById(patientId);
    if (!patient) {
      throw new NotFoundError("Patient not found");
    }
    if (patient.role !== "PATIENT") {
      throw new BadRequestError("Selected user is not a patient");
    }
    return patient;
  }

  async listVisibleTo(userId: string, role: string): Promise<(StudyEntity & { uploader?: { id: string; email: string; fullName: string; role: string }; patient?: { email: string; fullName: string }; radiologist?: { id: string; email: string; fullName: string } | null })[]> {
    return this.studies.findVisibleToUser(userId, role as "PATIENT" | "DOCTOR" | "RADIOLOGIST" | "ADMIN");
  }

  async getById(studyId: string, userId: string, role: string): Promise<StudyEntity & { uploader?: { id: string; email: string; fullName: string; role: string }; patient?: { email: string; fullName: string }; radiologist?: { id: string; email: string; fullName: string } | null }> {
    const study = await this.studies.findById(studyId) as StudyEntity & { uploader?: { id: string; email: string; fullName: string; role: string }; patient?: { email: string; fullName: string }; radiologist?: { id: string; email: string; fullName: string } | null };
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (!this.canView(study, userId, role)) {
      throw new ForbiddenError("You do not have permission to view this study");
    }
    return study;
  }

  async delete(studyId: string, userId: string, role: string): Promise<void> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (role !== "ADMIN" && study.uploaderId !== userId) {
      throw new ForbiddenError("You can only delete studies you uploaded");
    }
    await this.studies.delete(studyId);
    await this.auditLogs.create({
      userId,
      studyId,
      action: "STUDY_DELETED",
      metadata: { fileName: study.fileName },
    });
  }

  private assertCanUploadForPatient(uploaderRole: string, uploaderId: string, patientId: string): void {
    if (uploaderRole === "PATIENT" && uploaderId !== patientId) {
      throw new ForbiddenError("Patients can only upload studies for themselves");
    }
  }

  private canView(study: StudyEntity, userId: string, role: string): boolean {
    if (role === "ADMIN") return true;
    if (study.uploaderId === userId) return true;
    if (study.patientId === userId) return true;
    if (role === "RADIOLOGIST" && study.radiologistId === userId) return true;
    return false;
  }
}
