import type { StudyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import type { RadiologistAssignmentPort } from "../ports/radiologist-assignment.port.js";
import type { NotificationService } from "./notification.service.js";
import { AssignmentSource } from "../../domain/enums/assignment-source.enum.js";
import { logger } from "../../shared/logger.js";
import { env } from "../../config/env.js";

export class AssignmentScheduler {
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(
    private readonly studies: StudyRepository,
    private readonly assignmentService: RadiologistAssignmentPort,
    private readonly notifications?: NotificationService,
  ) {}

  start(): void {
    if (this.timer) return;
    const intervalMs = env.SCHEDULER_INTERVAL_MS;
    this.timer = setInterval(() => this.tick(), intervalMs);
    logger.info({ intervalMs, timeoutMinutes: env.RADIOLOGIST_ASSIGNMENT_TIMEOUT_MINUTES }, "Assignment scheduler started");
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      logger.info("Assignment scheduler stopped");
    }
  }

  async tick(): Promise<void> {
    try {
      const timeoutMinutes = env.RADIOLOGIST_ASSIGNMENT_TIMEOUT_MINUTES;
      const threshold = new Date(Date.now() - timeoutMinutes * 60 * 1000);
      const pending = await this.studies.findPendingAssignmentsOlderThan(threshold, 50);

      logger.info({ count: pending.length, threshold: threshold.toISOString() }, "Scheduler scan for timed-out pending assignments");

      for (const study of pending) {
        if (!study.radiologistId) continue;
        const previousRadiologistId = study.radiologistId;

        logger.info({ studyId: study.id, previousRadiologistId }, "Assignment timed out; reassigning");

        await this.studies.clearAssignment(study.id);

        const result = await this.assignmentService.assign(study.id, AssignmentSource.SCHEDULER, null, previousRadiologistId);

        if (result.assigned && this.notifications && study.patientId) {
          await this.notifications.notifyPatientReassignment({
            studyId: study.id,
            patientId: study.patientId,
            previousRadiologistId,
            reason: `Assignment timed out after ${timeoutMinutes} minutes`,
          }).catch((err) => logger.error({ error: err instanceof Error ? err.message : String(err), studyId: study.id }, "Failed to notify patient of scheduler reassignment"));
        }
      }
    } catch (err) {
      logger.error({ error: err instanceof Error ? err.message : String(err) }, "Assignment scheduler tick failed");
    }
  }
}
