import * as dotenv from "dotenv";
import * as path from "node:path";
import { z } from "zod";

dotenv.config({ path: path.resolve(process.cwd(), "..", "..", ".env.local") });

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.string().transform(Number).default("3000"),
  DATABASE_URL: z.string(),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  RABBITMQ_URL: z.string().default("amqp://shealth:shealth@localhost:5672"),
  JWT_SECRET: z.string().min(16),
  JWT_ACCESS_EXPIRES_IN: z.string().default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_ROUNDS: z.string().transform(Number).default("10"),
  STORAGE_ADAPTER: z.enum(["local", "s3"]).default("local"),
  STORAGE_LOCAL_DIR: z.string().default("./uploads"),
  QUEUE_ADAPTER: z.enum(["in-memory", "rabbitmq"]).default("in-memory"),
  DICOM_STORE_ADAPTER: z.enum(["mock", "orthanc"]).default("mock"),
  AI_SERVICE_ADAPTER: z.enum(["mock", "ai-serve"]).default("mock"),
  AI_SERVICE_URL: z.string().default("http://localhost:7001"),
  AI_EXCHANGE: z.string().default("mini_shealth"),
  AI_TOPIC: z.string().default("ai.analyze"),
  CALLBACK_BASE_URL: z.string().default("http://localhost:3000/api/v1/callbacks"),
  ORTHANC_URL: z.string().default("http://localhost:8042"),
  ORTHANC_USERNAME: z.string().default(""),
  ORTHANC_PASSWORD: z.string().default(""),
  LOG_LEVEL: z.enum(["trace", "debug", "info", "warn", "error", "fatal"]).default("info"),
  NOTIFICATION_ADAPTER: z.enum(["in-app", "email"]).default("in-app"),
  RADIOLOGIST_ASSIGNMENT_STRATEGY: z.enum(["round_robin", "least_loaded"]).default("round_robin"),
  RADIOLOGIST_ASSIGNMENT_TIMEOUT_MINUTES: z.string().transform(Number).default("15"),
  SCHEDULER_INTERVAL_MS: z.string().transform(Number).default("60000"),
  WEB_BASE_URL: z.string().default("http://localhost:5173"),
});

export type Env = z.infer<typeof envSchema>;
export const env = envSchema.parse(process.env);
