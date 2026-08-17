import type { NotificationPort, NotificationPayload } from "../../application/ports/notification.port.js";
import { logger } from "../../shared/logger.js";

export class EmailNotificationAdapter implements NotificationPort {
  async notify(payload: NotificationPayload): Promise<void> {
    // Production wiring: send via SMTP/SES. Console-only implementation to keep the build
    // dependency-free while satisfying the notification port contract.
    logger.info(
      { userId: payload.userId, type: payload.type, subject: payload.title },
      "Email notification dispatched (console mode)",
    );
  }
}
