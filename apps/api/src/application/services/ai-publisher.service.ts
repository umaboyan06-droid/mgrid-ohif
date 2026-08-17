import { env } from "../../config/env.js";
import type { MessageQueuePort } from "../../application/ports/message-queue.port.js";
import type { AiPublisherPort, AiJobPayload } from "../../application/ports/ai-publisher.port.js";
import type { AiServicePort } from "../../application/ports/ai-service.port.js";
import { InternalError } from "../../domain/errors/app-errors.js";
import { logger } from "../../shared/logger.js";

export class AiJobPublisher implements AiPublisherPort {
  constructor(
    private readonly messageQueue: MessageQueuePort,
    private readonly aiService: AiServicePort,
  ) {}

  async publish(job: AiJobPayload): Promise<void> {
    if (env.QUEUE_ADAPTER === "rabbitmq") {
      await this.messageQueue.publish(env.AI_TOPIC, job);
      logger.info({ studyId: job.studyId, topic: env.AI_TOPIC }, "AI job published to RabbitMQ");
      return;
    }

    logger.info({ studyId: job.studyId }, "Queue adapter disabled; calling AI service directly");

    try {
      const result = await this.aiService.analyze(job.studyId, job.fileObjectKey, job.modality);

      const response = await fetch(`${job.callbackUrl}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          studyId: job.studyId,
          status: result.status,
          summary: result.summary,
          findings: result.findings,
          raw: result.raw,
        }),
      });

      if (!response.ok) {
        const text = await response.text();
        throw new InternalError(`AI callback failed: ${response.status} ${text}`);
      }
    } catch (err) {
      logger.error({ studyId: job.studyId, error: err instanceof Error ? err.message : String(err) }, "Direct AI service call failed");
      throw new InternalError("Failed to dispatch AI job");
    }
  }
}
