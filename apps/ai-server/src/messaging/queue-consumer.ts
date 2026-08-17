import * as amqp from "amqplib";
import { env } from "../config/env.js";
import { logger } from "../shared/logger.js";
import type { AnalyzeJob } from "../domain/models.js";
import { AiAnalysisService } from "../services/ai-analysis.service.js";

export class QueueConsumer {
  private connection: amqp.ChannelModel | null = null;
  private channel: amqp.Channel | null = null;
  private readonly aiService = new AiAnalysisService();

  async start(): Promise<void> {
    this.connection = await amqp.connect(env.RABBITMQ_URL);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(env.AI_EXCHANGE, "topic", { durable: true });

    const { queue } = await this.channel.assertQueue("ai-server-queue", {
      durable: true,
      arguments: {
        "x-dead-letter-exchange": "",
        "x-dead-letter-routing-key": "ai.dlq",
      },
    });
    await this.channel.bindQueue(queue, env.AI_EXCHANGE, env.AI_TOPIC);
    await this.channel.prefetch(1);

    logger.info({ exchange: env.AI_EXCHANGE, topic: env.AI_TOPIC, queue }, "AI server queue consumer started");

    await this.channel.consume(queue, async (msg) => {
      if (!msg || !this.channel) return;
      try {
        const parsed = JSON.parse(msg.content.toString());
        const job = this.parseJob(parsed);
        await this.handle(job);
        this.channel.ack(msg);
      } catch (err) {
        logger.error({ error: err, message: msg.content.toString() }, "Failed to process AI job");
        this.channel.nack(msg, false, false);
      }
    });
  }

  private parseJob(parsed: unknown): AnalyzeJob {
    const payload = (parsed as { payload?: unknown }).payload ?? parsed;
    if (!payload || typeof payload !== "object") {
      throw new Error("Invalid AI job: payload missing");
    }
    const data = payload as Record<string, unknown>;
    for (const key of ["studyId", "patientId", "patientName", "modality", "fileObjectKey"]) {
      if (!data[key] || typeof data[key] !== "string") {
        throw new Error(`Invalid AI job: ${key} is required`);
      }
    }
    return {
      studyId: data.studyId as string,
      patientId: data.patientId as string,
      patientName: data.patientName as string,
      modality: data.modality as string,
      fileObjectKey: data.fileObjectKey as string,
      orthancInstanceId: typeof data.orthancInstanceId === "string" ? data.orthancInstanceId : undefined,
      orthancSeriesId: typeof data.orthancSeriesId === "string" ? data.orthancSeriesId : undefined,
      orthancStudyId: typeof data.orthancStudyId === "string" ? data.orthancStudyId : undefined,
      callbackUrl: typeof data.callbackUrl === "string" ? data.callbackUrl : "",
    };
  }

  private resolveCallbackUrl(job: AnalyzeJob): string {
    if (job.callbackUrl?.endsWith("/ai")) {
      return `${job.callbackUrl}/${job.studyId}`;
    }
    if (job.callbackUrl) {
      return job.callbackUrl;
    }
    return `${env.CALLBACK_BASE_URL}/ai/${job.studyId}`;
  }

  private async handle(job: AnalyzeJob): Promise<void> {
    logger.info({ studyId: job.studyId }, "Processing AI job");

    const result = await this.aiService.analyze(job);

    const callbackUrl = this.resolveCallbackUrl(job);

    const response = await fetch(callbackUrl, {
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
      throw new Error(`Callback failed: ${response.status} ${text}`);
    }

    logger.info({ studyId: job.studyId, callbackUrl }, "AI analysis result delivered");
  }

  async close(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }
}
