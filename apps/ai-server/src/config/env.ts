import * as dotenv from "dotenv";
import * as path from "node:path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), "..", "..", ".env.local") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  AI_SERVER_PORT: z.string().transform(Number).default("7001"),
  RABBITMQ_URL: z.string().default("amqp://shealth:shealth@localhost:5672"),
  AI_EXCHANGE: z.string().default("mini_shealth"),
  AI_TOPIC: z.string().default("ai.analyze"),
  CALLBACK_BASE_URL: z.string().default("http://localhost:3000/api/v1/callbacks"),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;
export const env = envSchema.parse(process.env);
