import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { errorHandler, requestLogger } from "./shared/middleware.js";
import analyzeRouter from "./http/analyze.controller.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.CALLBACK_BASE_URL, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogger);

  app.use("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/v1/ai", analyzeRouter);

  app.use(errorHandler);

  return app;
}
