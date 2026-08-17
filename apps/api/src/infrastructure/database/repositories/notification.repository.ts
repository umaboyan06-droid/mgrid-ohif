import { PrismaClient } from "@prisma/client";
import { prisma } from "../../../config/database.js";
import type { NotificationEntity } from "../../../domain/entities/index.js";

export class NotificationRepository {
  constructor(private readonly client: PrismaClient = prisma) {}

  async create(data: Omit<NotificationEntity, "id" | "createdAt" | "updatedAt">): Promise<NotificationEntity> {
    return this.client.notification.create({
      data: { ...data, read: false } as never,
    });
  }

  async findByUserId(userId: string, limit = 100): Promise<NotificationEntity[]> {
    return this.client.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  async markRead(id: string, userId: string): Promise<NotificationEntity | null> {
    try {
      return await this.client.notification.update({
        where: { id, userId },
        data: { read: true },
      });
    } catch {
      return null;
    }
  }

  async markAllRead(userId: string): Promise<number> {
    const result = await this.client.notification.updateMany({
      where: { userId, read: false },
      data: { read: true },
    });
    return result.count;
  }

  async countUnread(userId: string): Promise<number> {
    return this.client.notification.count({ where: { userId, read: false } });
  }
}

export const notificationRepository = new NotificationRepository();
