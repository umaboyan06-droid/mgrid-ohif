import type { StudyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import type { UserRepository } from "../../infrastructure/database/repositories/user.repository.js";
import type { ReportRepository } from "../../infrastructure/database/repositories/report.repository.js";
import type { AuditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import { env } from "../../config/env.js";

export interface RadiologistWorkload {
  radiologistId: string;
  fullName: string;
  email: string;
  pending: number;
  accepted: number;
  completed: number;
  total: number;
}

export interface AssignmentDashboard {
  activeRadiologists: number;
  pendingAssignments: number;
  acceptedAssignments: number;
  completedStudies: number;
  averageTurnaroundMinutes: number | null;
  slaBreaches: number;
  workloadDistribution: RadiologistWorkload[];
  currentStrategy: string;
  assignmentTimeoutMinutes: number;
}

export class AdminDashboardService {
  constructor(
    private readonly studies: StudyRepository,
    private readonly users: UserRepository,
    private readonly reports: ReportRepository,
    private readonly auditLogs: AuditLogRepository,
  ) {}

  async getDashboard(): Promise<AssignmentDashboard> {
    const [radiologists, pending, accepted, completed, allStudies] = await Promise.all([
      this.users.findManyByRole("RADIOLOGIST"),
      this.studies.findByStatus("RADIOLOGIST_REVIEW"),
      this.studies.findByStatus("RADIOLOGIST_ACCEPTED"),
      this.studies.findByStatus("REPORT_GENERATED"),
      this.studies.findAll(),
    ]);

    const workloadMap = new Map<string, RadiologistWorkload>();
    for (const rad of radiologists) {
      workloadMap.set(rad.id, {
        radiologistId: rad.id,
        fullName: rad.fullName,
        email: rad.email,
        pending: 0,
        accepted: 0,
        completed: 0,
        total: 0,
      });
    }

    for (const study of allStudies) {
      if (!study.radiologistId) continue;
      const entry = workloadMap.get(study.radiologistId);
      if (!entry) continue;
      entry.total += 1;
      if (study.assignmentStatus === "PENDING") entry.pending += 1;
      if (study.assignmentStatus === "ACCEPTED") entry.accepted += 1;
      if (study.status === "REPORT_GENERATED") entry.completed += 1;
    }

    const workloadDistribution = Array.from(workloadMap.values()).sort((a, b) => b.total - a.total);

    const turnaroundTimes: number[] = [];
    for (const study of completed) {
      if (study.assignmentRequestedAt && study.reportGeneratedAt) {
        const minutes = (study.reportGeneratedAt.getTime() - study.assignmentRequestedAt.getTime()) / 60000;
        if (minutes >= 0) turnaroundTimes.push(minutes);
      }
    }
    const averageTurnaroundMinutes = turnaroundTimes.length > 0
      ? Math.round(turnaroundTimes.reduce((a, b) => a + b, 0) / turnaroundTimes.length)
      : null;

    const timeoutMs = env.RADIOLOGIST_ASSIGNMENT_TIMEOUT_MINUTES * 60 * 1000;
    const now = Date.now();
    let slaBreaches = 0;
    for (const study of pending) {
      if (study.assignmentRequestedAt && now - study.assignmentRequestedAt.getTime() > timeoutMs) {
        slaBreaches += 1;
      }
    }

    return {
      activeRadiologists: radiologists.length,
      pendingAssignments: pending.length,
      acceptedAssignments: accepted.length,
      completedStudies: completed.length,
      averageTurnaroundMinutes,
      slaBreaches,
      workloadDistribution,
      currentStrategy: env.RADIOLOGIST_ASSIGNMENT_STRATEGY,
      assignmentTimeoutMinutes: env.RADIOLOGIST_ASSIGNMENT_TIMEOUT_MINUTES,
    };
  }
}
