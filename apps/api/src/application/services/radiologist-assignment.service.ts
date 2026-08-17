import type { StudyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import type { UserRepository } from "../../infrastructure/database/repositories/user.repository.js";
import type { JobRepository } from "../../infrastructure/database/repositories/job.repository.js";
import type { AuditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import type { NotificationService } from "./notification.service.js";
import type { AssignmentResult, AssignmentStrategy, RadiologistAssignmentPort } from "../ports/radiologist-assignment.port.js";
import type { StudyEntity, UserEntity } from "../../domain/entities/index.js";
import { AssignmentSource } from "../../domain/enums/assignment-source.enum.js";
import { StudyStatus, AssignmentStatus } from "../../domain/enums/study-status.enum.js";
import { NotFoundError, BadRequestError, ForbiddenError } from "../../domain/errors/app-errors.js";
import { logger } from "../../shared/logger.js";

export class RoundRobinStrategy implements AssignmentStrategy {
  private lastIndex = -1;

  select(candidates: UserEntity[], _study: StudyEntity): UserEntity | null {
    if (candidates.length === 0) return null;
    this.lastIndex = (this.lastIndex + 1) % candidates.length;
    return candidates[this.lastIndex];
  }
}

export class LeastLoadedStrategy implements AssignmentStrategy {
  select(candidates: UserEntity[], _study: StudyEntity, workload?: Map<string, number>): UserEntity | null {
    if (candidates.length === 0) return null;

    let best: UserEntity | null = null;
    let bestLoad = Number.MAX_SAFE_INTEGER;
    for (const candidate of candidates) {
      const load = workload?.get(candidate.id) ?? 0;
      if (load < bestLoad) {
        bestLoad = load;
        best = candidate;
      }
    }
    return best;
  }
}

export class RadiologistAssignmentService implements RadiologistAssignmentPort {
  private readonly strategy: AssignmentStrategy;

  constructor(
    private readonly studies: StudyRepository,
    private readonly users: UserRepository,
    private readonly jobs: JobRepository,
    private readonly auditLogs: AuditLogRepository,
    private readonly notifications?: NotificationService,
    strategy?: AssignmentStrategy,
  ) {
    this.strategy = strategy ?? new RoundRobinStrategy();
  }

  async acceptAssignment(studyId: string, radiologistId: string): Promise<AssignmentResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (study.radiologistId !== radiologistId) {
      throw new ForbiddenError("Study is not assigned to you");
    }
    if (study.assignmentStatus === AssignmentStatus.ACCEPTED) {
      return {
        assigned: true,
        studyId,
        radiologistId,
        radiologistName: study.radiologist?.fullName ?? null,
        source: study.assignmentSource ?? AssignmentSource.MANUAL,
        reason: "Already accepted",
      };
    }
    if (study.assignmentStatus !== AssignmentStatus.PENDING) {
      throw new BadRequestError(`Cannot accept assignment in status ${study.assignmentStatus}`);
    }

    await this.studies.acceptAssignment(studyId);

    await this.auditLogs.create({
      userId: radiologistId,
      studyId,
      action: "RADIOLOGIST_ACCEPTED",
      metadata: { radiologistId, assignmentStatus: AssignmentStatus.ACCEPTED },
    });

    logger.info({ studyId, radiologistId }, "Radiologist accepted study assignment");

    return {
      assigned: true,
      studyId,
      radiologistId,
      radiologistName: study.radiologist?.fullName ?? null,
      source: study.assignmentSource ?? AssignmentSource.MANUAL,
      reason: null,
    };
  }

  async rejectAssignment(studyId: string, radiologistId: string, reason?: string): Promise<AssignmentResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (study.radiologistId !== radiologistId) {
      throw new ForbiddenError("Study is not assigned to you");
    }
    if (study.assignmentStatus !== AssignmentStatus.PENDING) {
      throw new BadRequestError(`Cannot reject assignment in status ${study.assignmentStatus}`);
    }

    await this.studies.rejectAssignment(studyId, reason ?? "Rejected by radiologist");

    await this.auditLogs.create({
      userId: radiologistId,
      studyId,
      action: "RADIOLOGIST_REJECTED",
      metadata: { radiologistId, reason },
    });

    await this.jobs.create({
      studyId,
      type: "RADIOLOGIST_ASSIGN",
      payload: { previousRadiologistId: radiologistId, reason },
      result: null,
      errorMessage: null,
      maxAttempts: 1,
      startedAt: null,
      completedAt: null,
    });

    await this.studies.clearAssignment(studyId);

    if (this.notifications && study.patientId) {
      await this.notifications.notifyPatientReassignment({
        studyId,
        patientId: study.patientId,
        previousRadiologistId: radiologistId,
        reason: reason ?? "Rejected by radiologist",
      }).catch((err) => logger.error({ error: err instanceof Error ? err.message : String(err), studyId }, "Failed to notify patient of reassignment"));
    }

    const reassignment = await this.assign(studyId, AssignmentSource.WORKLOAD_QUEUE, null);

    logger.info({ studyId, radiologistId, reassigned: reassignment.assigned }, "Radiologist rejected study assignment; reassignment attempted");

    return reassignment;
  }

  async getAssignmentQueue(limit: number): Promise<StudyEntity[]> {
    return this.studies.findAwaitingAssignment(limit);
  }

  async getRadiologistQueue(radiologistId: string, _limit: number): Promise<StudyEntity[]> {
    return this.studies.findAssignedToRadiologist(radiologistId);
  }

  async assignManual(studyId: string, radiologistId: string, requestedById: string): Promise<AssignmentResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (study.radiologistId) {
      throw new BadRequestError("Study is already assigned to a radiologist");
    }
    const radiologist = await this.users.findById(radiologistId);
    if (!radiologist || radiologist.role !== "RADIOLOGIST") {
      throw new BadRequestError("Selected user is not a radiologist");
    }
    return this.assignToStudy(studyId, radiologist, AssignmentSource.MANUAL, requestedById);
  }

  async assign(studyId: string, source: string, requestedById?: string | null, excludeRadiologistId?: string | null): Promise<AssignmentResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (study.radiologistId) {
      logger.info({ studyId, radiologistId: study.radiologistId }, "Study already has a radiologist; skipping assignment");
      return {
        assigned: false,
        studyId,
        radiologistId: study.radiologistId,
        radiologistName: study.radiologist?.fullName ?? null,
        source,
        reason: "Already assigned",
      };
    }

    let radiologists = await this.users.findManyByRole("RADIOLOGIST");
    if (radiologists.length === 0) {
      const reason = "No radiologists available";
      await this.studies.recordAssignmentFailure(studyId, reason);
      logger.warn({ studyId }, reason);
      return { assigned: false, studyId, radiologistId: null, radiologistName: null, source, reason };
    }

    if (excludeRadiologistId) {
      radiologists = radiologists.filter((r) => r.id !== excludeRadiologistId);
      if (radiologists.length === 0) {
        const reason = "Only excluded radiologist available; cannot reassign";
        await this.studies.recordAssignmentFailure(studyId, reason);
        logger.warn({ studyId, excludeRadiologistId }, reason);
        return { assigned: false, studyId, radiologistId: null, radiologistName: null, source, reason };
      }
    }

    let selected: UserEntity | null;
    if (this.strategy instanceof LeastLoadedStrategy) {
      const workload = await this.studies.countActiveAssignmentsByRadiologist(radiologists.map((r) => r.id));
      selected = this.strategy.select(radiologists, study, workload);
    } else {
      selected = this.strategy.select(radiologists, study);
    }

    if (!selected) {
      const reason = "Strategy did not select a radiologist";
      await this.studies.recordAssignmentFailure(studyId, reason);
      return { assigned: false, studyId, radiologistId: null, radiologistName: null, source, reason };
    }

    return this.assignToStudy(studyId, selected, source, requestedById ?? null);
  }

  private async assignToStudy(
    studyId: string,
    radiologist: UserEntity,
    source: string,
    requestedById: string | null,
  ): Promise<AssignmentResult> {
    const study = await this.studies.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    const updatedStudy = await this.studies.assignRadiologist(studyId, radiologist.id, source);

    await this.jobs.create({
      studyId,
      type: "RADIOLOGIST_ASSIGN",
      payload: { radiologistId: radiologist.id, source },
      result: null,
      errorMessage: null,
      maxAttempts: 1,
      startedAt: null,
      completedAt: null,
    });

    await this.auditLogs.create({
      userId: requestedById,
      studyId,
      action: "RADIOLOGIST_ASSIGNED",
      metadata: { radiologistId: radiologist.id, radiologistName: radiologist.fullName, source, auto: source !== AssignmentSource.MANUAL },
    });

    if (this.notifications) {
      await this.notifications.notifyRadiologistAssigned({
        studyId,
        radiologistId: radiologist.id,
        radiologistName: radiologist.fullName,
        patientId: study.patientId,
        source,
      }).catch((err) => logger.error({ error: err instanceof Error ? err.message : String(err), studyId }, "Failed to notify radiologist"));
    }

    logger.info({ studyId, radiologistId: radiologist.id, source }, "Radiologist assigned to study");

    return {
      assigned: true,
      studyId,
      radiologistId: radiologist.id,
      radiologistName: radiologist.fullName,
      source,
      reason: null,
    };
  }
}
