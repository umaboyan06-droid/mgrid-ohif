import "./config/load-env.js";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./config/database.js";
import { logger } from "./shared/logger.js";
import { createMessageQueue, createNotification, createAssignmentStrategy } from "./config/adapters.js";
import { NotificationService } from "./application/services/notification.service.js";
import { AssignmentScheduler } from "./application/services/assignment-scheduler.service.js";
import { RadiologistAssignmentService } from "./application/services/radiologist-assignment.service.js";
import { studyRepository, userRepository, jobRepository, auditLogRepository, notificationRepository } from "./infrastructure/database/repositories/index.js";

async function main() {
  await prisma.$connect();
  logger.info({ database: "connected" }, "Database connected");

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT }, `Server listening on port ${env.PORT}`);
  });

  const messageQueue = env.QUEUE_ADAPTER === "rabbitmq" ? createMessageQueue() : null;

  const notificationService = new NotificationService(createNotification(), studyRepository, userRepository, notificationRepository);
  const assignmentService = new RadiologistAssignmentService(
    studyRepository,
    userRepository,
    jobRepository,
    auditLogRepository,
    notificationService,
    createAssignmentStrategy(),
  );
  const scheduler = new AssignmentScheduler(studyRepository, assignmentService, notificationService);
  scheduler.start();

  async function shutdown(signal: string): Promise<void> {
    logger.info({ signal }, "Shutting down API server");
    server.close(async () => {
      await prisma.$disconnect();
      if (messageQueue && typeof messageQueue.close === "function") {
        await messageQueue.close();
      }
      scheduler.stop();
      logger.info("API server shutdown complete");
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

main().catch((err) => {
  logger.error({ error: err }, "Failed to start server");
  process.exit(1);
});
