import { env } from "./env.js";
import { LocalStorageAdapter } from "../infrastructure/storage/local-storage.adapter.js";
import { OrthancAdapter } from "../infrastructure/dicom/orthanc.adapter.js";
import { RabbitmqAdapter } from "../infrastructure/messaging/rabbitmq.adapter.js";
import { MockAiAdapter } from "../infrastructure/ai/mock-ai.adapter.js";
import { AiServeAdapter } from "../infrastructure/ai/ai-serve.adapter.js";
import type { FileStoragePort } from "../application/ports/file-storage.port.js";
import type { DicomStorePort } from "../application/ports/dicom-store.port.js";
import type { MessageQueuePort } from "../application/ports/message-queue.port.js";
import type { AiServicePort } from "../application/ports/ai-service.port.js";

export function createFileStorage(): FileStoragePort {
  switch (env.STORAGE_ADAPTER) {
    case "local":
    default:
      return new LocalStorageAdapter();
  }
}

export function createDicomStore(): DicomStorePort {
  switch (env.DICOM_STORE_ADAPTER) {
    case "orthanc":
      return new OrthancAdapter();
    case "mock":
    default:
      return {
        push: async () => ({ instanceId: "mock-instance", seriesId: "mock-series", studyId: "mock-study" }),
      };
  }
}

export function createMessageQueue(): MessageQueuePort {
  switch (env.QUEUE_ADAPTER) {
    case "rabbitmq":
      return new RabbitmqAdapter();
    case "in-memory":
    default:
      return {
        publish: async () => {},
        subscribe: async () => {},
      };
  }
}

export function createAiService(): AiServicePort {
  switch (env.AI_SERVICE_ADAPTER) {
    case "ai-serve":
      return new AiServeAdapter(env.AI_SERVICE_URL);
    case "mock":
    default:
      return new MockAiAdapter();
  }
}
import type { NotificationPort } from "../application/ports/notification.port.js";
import { InAppNotificationAdapter } from "../infrastructure/notifications/in-app.adapter.js";
import { EmailNotificationAdapter } from "../infrastructure/notifications/email.adapter.js";
import type { AssignmentStrategy } from "../application/ports/radiologist-assignment.port.js";
import { RoundRobinStrategy, LeastLoadedStrategy } from "../application/services/radiologist-assignment.service.js";

export function createNotification(): NotificationPort {
  switch (env.NOTIFICATION_ADAPTER) {
    case "email":
      return new EmailNotificationAdapter();
    case "in-app":
    default:
      return new InAppNotificationAdapter();
  }
}

export function createAssignmentStrategy(): AssignmentStrategy {
  switch (env.RADIOLOGIST_ASSIGNMENT_STRATEGY) {
    case "least_loaded":
      return new LeastLoadedStrategy();
    case "round_robin":
    default:
      return new RoundRobinStrategy();
  }
}
