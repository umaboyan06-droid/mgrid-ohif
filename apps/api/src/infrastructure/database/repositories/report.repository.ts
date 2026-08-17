import { PrismaClient } from "@prisma/client";
import { prisma } from "../../../config/database.js";
import type { ReportEntity } from "../../../domain/entities/index.js";

export class ReportRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: Omit<ReportEntity, "id" | "createdAt" | "updatedAt">): Promise<ReportEntity> {
    return this.client.report.create({ data: data as never });
  }

  async findByStudyId(studyId: string): Promise<(ReportEntity & { radiologist: { email: string; fullName: string } }) | null> {
    return this.client.report.findUnique({
      where: { studyId },
      include: { radiologist: { select: { email: true, fullName: true } } },
    }) as never;
  }

  async update(studyId: string, data: Partial<Pick<ReportEntity, "findings" | "notes">>): Promise<ReportEntity> {
    return this.client.report.update({ where: { studyId }, data });
  }
}

export const reportRepository = new ReportRepository();
