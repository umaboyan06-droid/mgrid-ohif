import * as amqp from "amqplib";
import type { ChannelModel, Channel, ConsumeMessage } from "amqplib";
import { env } from "../../config/env.js";
import { logger } from "../../shared/logger.js";
import type { MessageQueuePort } from "../../application/ports/message-queue.port.js";
import { InternalError } from "../../domain/errors/app-errors.js";

export class RabbitmqAdapter implements MessageQueuePort {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private readonly exchangeName = env.AI_EXCHANGE;

  async ensureChannel(): Promise<Channel> {
    if (this.channel) {
      return this.channel;
    }

    this.connection = await amqp.connect(env.RABBITMQ_URL);
    this.channel = await this.connection.createChannel();
    await this.channel.assertExchange(this.exchangeName, "topic", { durable: true });
    logger.info({ url: env.RABBITMQ_URL, exchange: this.exchangeName }, "RabbitMQ publisher connected");
    return this.channel;
  }

  async publish(topic: string, payload: unknown): Promise<void> {
    const channel = await this.ensureChannel();
    const message = Buffer.from(JSON.stringify({ topic, payload, timestamp: new Date().toISOString() }));

    const sent = channel.publish(this.exchangeName, topic, message, { persistent: true });
    if (!sent) {
      throw new InternalError("RabbitMQ publish was rejected by the channel");
    }

    logger.info({ topic, exchange: this.exchangeName }, "Message published to RabbitMQ");
  }

  async subscribe(topic: string, handler: (payload: unknown) => Promise<void>): Promise<void> {
    const channel = await this.ensureChannel();
    const { queue } = await channel.assertQueue("", { exclusive: true });
    await channel.bindQueue(queue, this.exchangeName, topic);

    await channel.consume(queue, async (msg: ConsumeMessage | null) => {
      if (!msg) return;
      try {
        const parsed = JSON.parse(msg.content.toString());
        await handler(parsed.payload ?? parsed);
        channel.ack(msg);
      } catch (err) {
        logger.error({ error: err, topic }, "Failed to process RabbitMQ message");
        channel.nack(msg, false, false);
      }
    });

    logger.info({ topic, queue }, "RabbitMQ subscriber bound");
  }

  async close(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
    this.channel = null;
    this.connection = null;
  }
}
