import pino from "pino";
import { env } from "../config/env.js";

export const logger = pino({
  level: env.LOG_LEVEL,
  transport:
    env.NODE_ENV === "development"
      ? {
          target: "pino-pretty",
          options: {
            colorize: true,
          },
        }
      : undefined,
});

export function logError(err: unknown, context?: Record<string, unknown>): void {
  if (err instanceof Error) {
    logger.error({ ...context, error: err.message, stack: err.stack }, "Unhandled error");
  } else {
    logger.error({ ...context, error: err }, "Unhandled error");
  }
}
