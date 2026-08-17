import { PrismaClient } from "@prisma/client";
import { prisma } from "../../../config/database.js";
import type { JobEntity } from "../../../domain/entities/index.js";

export class JobRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: Omit<JobEntity, "id" | "status" | "attempts" | "createdAt" | "updatedAt" | "scheduledAt">): Promise<JobEntity> {
    return this.client.job.create({
      data: {
        ...data,
        status: "PENDING",
        attempts: 0,
      } as never,
    });
  }

  async findPendingJobs(limit = 100): Promise<JobEntity[]> {
    return this.client.job.findMany({
      where: {
        status: { in: ["PENDING", "RETRYING"] },
        scheduledAt: { lte: new Date() },
      },
      take: limit,
      orderBy: { scheduledAt: "asc" },
    });
  }

  async markRunning(id: string): Promise<JobEntity> {
    return this.client.job.update({
      where: { id },
      data: { status: "RUNNING", startedAt: new Date(), attempts: { increment: 1 } },
    });
  }

  async markCompleted(id: string, result?: unknown): Promise<JobEntity> {
    return this.client.job.update({
      where: { id },
      data: { status: "COMPLETED", result: result as never, completedAt: new Date() },
    });
  }

  async markFailed(id: string, errorMessage: string, retryAt?: Date): Promise<JobEntity> {
    const job = await this.client.job.findUnique({ where: { id } });
    const attempts = (job?.attempts ?? 0) + 1;
    const status = attempts < (job?.maxAttempts ?? 3) ? "RETRYING" : "FAILED";
    return this.client.job.update({
      where: { id },
      data: { status, errorMessage, scheduledAt: retryAt ?? new Date(Date.now() + 5000) },
    });
  }

  async findByStudyId(studyId: string): Promise<JobEntity[]> {
    return this.client.job.findMany({ where: { studyId }, orderBy: { createdAt: "desc" } });
  }

  async updateStatus(id: string, status: JobEntity["status"], extra?: Partial<Omit<JobEntity, "id" | "createdAt" | "updatedAt">>): Promise<JobEntity> {
    return this.client.job.update({
      where: { id },
      data: { status, ...extra } as never,
    });
  }
}

export const jobRepository = new JobRepository();
