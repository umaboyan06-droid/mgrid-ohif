import "./config/load-env.js";
import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { QueueConsumer } from "./messaging/queue-consumer.js";
import { logger } from "./shared/logger.js";

async function main() {
  const app = createApp();
  const consumer = new QueueConsumer();

  await consumer.start();

  app.listen(env.AI_SERVER_PORT, () => {
    logger.info({ port: env.AI_SERVER_PORT }, "AI server listening");
  });

  process.on("SIGTERM", async () => {
    logger.info("Shutting down AI server");
    await consumer.close();
    process.exit(0);
  });
}

main().catch((err) => {
  logger.error({ error: err }, "Failed to start AI server");
  process.exit(1);
});
