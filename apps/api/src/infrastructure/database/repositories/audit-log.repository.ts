import { PrismaClient } from "@prisma/client";
import { prisma } from "../../../config/database.js";
import type { AuditLogEntity } from "../../../domain/entities/index.js";

export class AuditLogRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: Omit<AuditLogEntity, "id" | "createdAt">): Promise<AuditLogEntity> {
    return this.client.auditLog.create({ data: data as never });
  }

  async findByStudyId(studyId: string): Promise<AuditLogEntity[]> {
    return this.client.auditLog.findMany({
      where: { studyId },
      orderBy: { createdAt: "desc" },
    });
  }

  async findRecent(limit = 100): Promise<AuditLogEntity[]> {
    return this.client.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: limit });
  }
}

export const auditLogRepository = new AuditLogRepository();
