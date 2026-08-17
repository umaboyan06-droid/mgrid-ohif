import { PrismaClient, type StudyStatus } from "@prisma/client";
import { prisma } from "../../../config/database.js";
import type { StudyEntity } from "../../../domain/entities/index.js";

export class StudyRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: Omit<StudyEntity, "id" | "createdAt" | "updatedAt" | "status">): Promise<StudyEntity> {
    return this.client.study.create({ data: data as never });
  }

  async findById(id: string): Promise<(StudyEntity & { uploader?: { email: string; fullName: string }; patient?: { email: string; fullName: string }; radiologist?: { email: string; fullName: string } | null }) | null> {
    return this.client.study.findUnique({
      where: { id },
      include: {
        uploader: { select: { id: true, email: true, fullName: true, role: true } },
        patient: { select: { email: true, fullName: true } },
        radiologist: { select: { id: true, email: true, fullName: true } },
      },
    }) as never;
  }

  async findVisibleToUser(
    userId: string,
    role: "PATIENT" | "DOCTOR" | "RADIOLOGIST" | "ADMIN",
  ): Promise<(StudyEntity & { uploader?: { id: string; email: string; fullName: string; role: string }; patient?: { email: string; fullName: string }; radiologist?: { id: string; email: string; fullName: string } | null })[]> {
    if (role === "ADMIN") {
      return this.client.study.findMany({
        orderBy: { createdAt: "desc" },
        include: {
          uploader: { select: { id: true, email: true, fullName: true, role: true } },
          patient: { select: { email: true, fullName: true } },
          radiologist: { select: { id: true, email: true, fullName: true } },
        },
      }) as never;
    }
    if (role === "RADIOLOGIST") {
      return this.client.study.findMany({
        where: {
          OR: [{ radiologistId: userId }, { uploaderId: userId }],
        },
        orderBy: { createdAt: "desc" },
        include: {
          uploader: { select: { id: true, email: true, fullName: true, role: true } },
          patient: { select: { email: true, fullName: true } },
          radiologist: { select: { id: true, email: true, fullName: true } },
        },
      }) as never;
    }
    return this.client.study.findMany({
      where: {
        OR: [{ uploaderId: userId }, { patientId: userId }],
      },
      orderBy: { createdAt: "desc" },
      include: {
        uploader: { select: { id: true, email: true, fullName: true, role: true } },
        patient: { select: { email: true, fullName: true } },
        radiologist: { select: { id: true, email: true, fullName: true } },
      },
    }) as never;
  }

  async updateStatus(id: string, status: StudyEntity["status"], extra?: Partial<Omit<StudyEntity, "id" | "createdAt" | "updatedAt">>): Promise<StudyEntity> {
    return this.client.study.update({
      where: { id },
      data: { status, ...extra } as never,
    });
  }

  async assignRadiologist(id: string, radiologistId: string, source?: string): Promise<StudyEntity> {
    return this.client.study.update({
      where: { id },
      data: {
        radiologistId,
        status: "RADIOLOGIST_REVIEW",
        assignmentStatus: "PENDING",
        radiologistReviewStartedAt: new Date(),
        assignmentSource: source ?? "manual",
        assignmentRequestedAt: new Date(),
        assignmentAcceptedAt: null,
        assignmentRejectedAt: null,
        assignmentFailureReason: null,
      },
    });
  }

  async acceptAssignment(id: string): Promise<StudyEntity> {
    return this.client.study.update({
      where: { id },
      data: {
        status: "RADIOLOGIST_ACCEPTED",
        assignmentStatus: "ACCEPTED",
        assignmentAcceptedAt: new Date(),
      },
    });
  }

  async rejectAssignment(id: string, reason?: string): Promise<StudyEntity> {
    return this.client.study.update({
      where: { id },
      data: {
        assignmentStatus: "REJECTED",
        assignmentRejectedAt: new Date(),
        assignmentFailureReason: reason ?? null,
      },
    });
  }

  async clearAssignment(id: string): Promise<StudyEntity> {
    return this.client.study.update({
      where: { id },
      data: {
        radiologistId: null,
        status: "AI_COMPLETE",
        assignmentStatus: "PENDING",
        assignmentSource: null,
        assignmentRequestedAt: null,
        assignmentAcceptedAt: null,
        assignmentRejectedAt: null,
        assignmentFailureReason: null,
        radiologistReviewStartedAt: null,
      },
    });
  }

  async recordAssignmentFailure(id: string, reason: string): Promise<StudyEntity> {
    return this.client.study.update({
      where: { id },
      data: { assignmentFailureReason: reason },
    });
  }

  async findAwaitingAssignment(limit = 100): Promise<StudyEntity[]> {
    return this.client.study.findMany({
      where: {
        status: "AI_COMPLETE",
        radiologistId: null,
        assignmentStatus: "PENDING",
      },
      orderBy: { createdAt: "asc" },
      take: limit,
    });
  }

  async findAssignedToRadiologist(radiologistId: string): Promise<StudyEntity[]> {
    return this.client.study.findMany({
      where: { radiologistId },
      orderBy: { createdAt: "desc" },
    });
  }

  async countActiveAssignmentsByRadiologist(radiologistIds: string[]): Promise<Map<string, number>> {
    const counts = await this.client.study.groupBy({
      by: ["radiologistId"],
      where: {
        radiologistId: { in: radiologistIds },
        assignmentStatus: { in: ["PENDING", "ACCEPTED"] },
      },
      _count: { radiologistId: true },
    });
    const map = new Map<string, number>();
    for (const row of counts) {
      if (row.radiologistId) {
        map.set(row.radiologistId, row._count.radiologistId);
      }
    }
    return map;
  }

  async findPendingAssignmentsOlderThan(threshold: Date, limit = 100): Promise<StudyEntity[]> {
    return this.client.study.findMany({
      where: {
        assignmentStatus: "PENDING",
        assignmentRequestedAt: { lt: threshold },
        radiologistId: { not: null },
      },
      orderBy: { assignmentRequestedAt: "asc" },
      take: limit,
    });
  }

  async findAll(): Promise<StudyEntity[]> {
    return this.client.study.findMany({ orderBy: { createdAt: "desc" } });
  }

  async findByStatus(status: StudyStatus): Promise<StudyEntity[]> {
    return this.client.study.findMany({ where: { status } });
  }

  async delete(id: string): Promise<void> {
    await this.client.study.delete({ where: { id } });
  }
}

export const studyRepository = new StudyRepository();
