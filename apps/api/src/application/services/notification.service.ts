import type { NotificationPort, NotificationPayload } from "../ports/notification.port.js";
import type { StudyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import type { UserRepository } from "../../infrastructure/database/repositories/user.repository.js";
import type { NotificationRepository } from "../../infrastructure/database/repositories/notification.repository.js";
import { logger } from "../../shared/logger.js";

export interface NotifyAssignmentInput {
  studyId: string;
  radiologistId: string;
  radiologistName: string;
  patientId: string;
  source: string;
}

export interface NotifyReportInput {
  studyId: string;
  patientId: string;
  reportSummary: string;
}

export interface NotifyReassignmentInput {
  studyId: string;
  patientId: string;
  previousRadiologistId?: string | null;
  reason?: string | null;
}

export class NotificationService {
  constructor(
    private readonly notificationAdapter: NotificationPort,
    private readonly studies: StudyRepository,
    private readonly users: UserRepository,
    private readonly notifications: NotificationRepository,
  ) {}

  async notifyRadiologistAssigned(input: NotifyAssignmentInput): Promise<void> {
    await this.persist({
      userId: input.radiologistId,
      type: "RADIOLOGIST_ASSIGNED",
      title: "New study assigned",
      body: `Study ${input.studyId} has been assigned to you for review (source: ${input.source}).`,
      metadata: {
        studyId: input.studyId,
        patientId: input.patientId,
        source: input.source,
      },
    });
    logger.info({ studyId: input.studyId, radiologistId: input.radiologistId }, "Notified radiologist of assignment");
  }

  async notifyPatientReportReady(input: NotifyReportInput): Promise<void> {
    await this.persist({
      userId: input.patientId,
      type: "PATIENT_REPORT_READY",
      title: "Your radiology report is ready",
      body: `Study ${input.studyId} report is now available for review.`,
      metadata: { studyId: input.studyId },
    });
    logger.info({ studyId: input.studyId, patientId: input.patientId }, "Notified patient of report");
  }

  async notifyPatientReassignment(input: NotifyReassignmentInput): Promise<void> {
    await this.persist({
      userId: input.patientId,
      type: "PATIENT_REASSIGNMENT",
      title: "Study reassigned to another radiologist",
      body: `Study ${input.studyId} is being reassigned${input.reason ? ` (${input.reason})` : ""}.`,
      metadata: { studyId: input.studyId, reason: input.reason },
    });
    logger.info({ studyId: input.studyId, patientId: input.patientId }, "Notified patient of reassignment");
  }

  private async persist(payload: NotificationPayload): Promise<void> {
    await this.notifications.create({
      userId: payload.userId,
      type: payload.type,
      title: payload.title,
      body: payload.body,
      read: false,
      metadata: payload.metadata ?? {},
    });
    await this.notificationAdapter.notify(payload).catch((err) => {
      logger.error({ error: err instanceof Error ? err.message : String(err), userId: payload.userId }, "Notification adapter failed");
    });
  }
}
