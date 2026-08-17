import { PrismaClient } from "@prisma/client";
import { prisma } from "../../config/database.js";
import { UserRepository } from "./repositories/user.repository.js";
import { StudyRepository } from "./repositories/study.repository.js";
import { JobRepository } from "./repositories/job.repository.js";
import { ReportRepository } from "./repositories/report.repository.js";
import { AuditLogRepository } from "./repositories/audit-log.repository.js";

export function createRepositories(client: PrismaClient = prisma) {
  return {
    users: new UserRepository(client),
    studies: new StudyRepository(client),
    jobs: new JobRepository(client),
    reports: new ReportRepository(client),
    auditLogs: new AuditLogRepository(client),
  };
}

export type Repositories = ReturnType<typeof createRepositories>;
