import type { NotificationPort, NotificationPayload } from "../../application/ports/notification.port.js";
import { logger } from "../../shared/logger.js";

export class InAppNotificationAdapter implements NotificationPort {
  async notify(payload: NotificationPayload): Promise<void> {
    logger.info({ userId: payload.userId, type: payload.type, title: payload.title }, "In-app notification dispatched");
  }
}
