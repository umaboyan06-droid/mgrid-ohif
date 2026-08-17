import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { errorHandler, notFoundHandler, requestLogger } from "./shared/middleware.js";
import authRoutes from "./modules/auth/auth.routes.js";
import studyRoutes from "./modules/studies/study.routes.js";
import orthancRoutes from "./modules/studies/orthanc.routes.js";
import callbackRoutes from "./modules/callbacks/callback.routes.js";
import radiologistAssignmentRoutes from "./modules/radiologists/radiologist-assignment.routes.js";
import radiologistReportRoutes from "./modules/radiologists/radiologist-report.routes.js";
import adminRoutes from "./modules/admin/admin.routes.js";

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.WEB_BASE_URL, credentials: true }));
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));
  app.use(requestLogger);

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/studies", studyRoutes);
  app.use("/api/v1/studies", orthancRoutes);
  app.use("/api/v1/callbacks", callbackRoutes);
  app.use("/api/v1/radiologists/assignments", radiologistAssignmentRoutes);
  app.use("/api/v1/radiologists/reports", radiologistReportRoutes);
  app.use("/api/v1/admin", adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
