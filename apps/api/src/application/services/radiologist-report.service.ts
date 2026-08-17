import type { ReportRepository } from "../../infrastructure/database/repositories/report.repository.js";
import type { StudyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import type { AuditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import type { NotificationService } from "./notification.service.js";
import type { StudyEntity } from "../../domain/entities/index.js";
import { NotFoundError, ForbiddenError, BadRequestError } from "../../domain/errors/app-errors.js";
import { logger } from "../../shared/logger.js";

export interface SaveDraftInput {
  findings: string;
  notes?: string | null;
}

export interface ReportDraftResult {
  studyId: string;
  radiologistId: string;
  findings: string;
  notes: string | null;
  updatedAt: string;
}

export interface ReportResult {
  studyId: string;
  status: string;
  reportGeneratedAt: string;
}

export interface RadiologyReportSummary {
  studyId: string;
  patientName: string;
  patientId: string;
  modality: string;
  fileName: string;
  findings: string;
  notes: string | null;
  radiologistId: string;
  radiologistName: string | null;
  reportGeneratedAt: string | null;
  status: string;
}

export class RadiologistReportService {
  constructor(
    private readonly studies: StudyRepository,
    private readonly reports: ReportRepository,
    private readonly auditLogs: AuditLogRepository,
    private readonly notifications?: NotificationService,
  ) {}

  async saveDraft(studyId: string, radiologistId: string, input: SaveDraftInput): Promise<ReportDraftResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (study.radiologistId !== radiologistId) {
      throw new ForbiddenError("Study is not assigned to you");
    }

    const existing = await this.reports.findByStudyId(studyId);
    if (existing) {
      await this.reports.update(studyId, {
        findings: input.findings,
        notes: input.notes ?? null,
      });
    } else {
      await this.reports.create({
        studyId,
        radiologistId,
        findings: input.findings,
        notes: input.notes ?? null,
      });
    }

    await this.auditLogs.create({
      userId: radiologistId,
      studyId,
      action: "REPORT_DRAFT_SAVED",
      metadata: { findingsLength: input.findings.length },
    });

    logger.info({ studyId, radiologistId }, "Radiologist saved report draft");

    return {
      studyId,
      radiologistId,
      findings: input.findings,
      notes: input.notes ?? null,
      updatedAt: new Date().toISOString(),
    };
  }

  async submitReport(studyId: string, radiologistId: string, input: SaveDraftInput): Promise<ReportResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (study.radiologistId !== radiologistId) {
      throw new ForbiddenError("Study is not assigned to you");
    }

    const existing = await this.reports.findByStudyId(studyId);
    if (existing) {
      await this.reports.update(studyId, {
        findings: input.findings,
        notes: input.notes ?? null,
      });
    } else {
      await this.reports.create({
        studyId,
        radiologistId,
        findings: input.findings,
        notes: input.notes ?? null,
      });
    }

    await this.studies.updateStatus(studyId, "REPORT_GENERATED", {
      reportGeneratedAt: new Date(),
    });

    await this.auditLogs.create({
      userId: radiologistId,
      studyId,
      action: "REPORT_SUBMITTED",
      metadata: { findingsLength: input.findings.length },
    });

    if (this.notifications && study.patientId) {
      await this.notifications.notifyPatientReportReady({
        studyId,
        patientId: study.patientId,
        reportSummary: input.findings.slice(0, 200),
      }).catch((err) => logger.error({ error: err instanceof Error ? err.message : String(err), studyId }, "Failed to notify patient of report"));
    }

    logger.info({ studyId, radiologistId }, "Radiologist submitted final report");

    return {
      studyId,
      status: "REPORT_GENERATED",
      reportGeneratedAt: new Date().toISOString(),
    };
  }

  async getRadiologistReportSummary(studyId: string, userId: string, role: string): Promise<RadiologyReportSummary> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }

    if (!this.canViewReport(study, userId, role)) {
      throw new ForbiddenError("You do not have permission to view this report");
    }

    const report = await this.reports.findByStudyId(studyId);
    if (!report) {
      throw new NotFoundError("Report not found");
    }

    return {
      studyId: study.id,
      patientName: study.patientName,
      patientId: study.patientId,
      modality: study.modality,
      fileName: study.fileName,
      findings: report.findings,
      notes: report.notes,
      radiologistId: report.radiologistId,
      radiologistName: report.radiologist?.fullName ?? null,
      reportGeneratedAt: report.createdAt.toISOString(),
      status: study.status,
    };
  }

  private canViewReport(study: StudyEntity, userId: string, role: string): boolean {
    if (role === "ADMIN") return true;
    if (study.patientId === userId) return true;
    if (study.uploaderId === userId) return true;
    if (role === "RADIOLOGIST" && study.radiologistId === userId) return true;
    return false;
  }
}
