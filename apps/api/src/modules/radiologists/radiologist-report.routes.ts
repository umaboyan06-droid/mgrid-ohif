import { Router, Request, Response } from "express";
import { requireAuth, requireRole } from "../auth/guards/jwt.guard.js";
import { asyncHandler } from "../../shared/middleware.js";
import { ok } from "../../shared/response.js";
import { z } from "zod";
import { RadiologistReportService } from "../../application/services/radiologist-report.service.js";
import { studyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import { reportRepository } from "../../infrastructure/database/repositories/report.repository.js";
import { auditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import { notificationRepository } from "../../infrastructure/database/repositories/notification.repository.js";
import { userRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { NotificationService } from "../../application/services/notification.service.js";
import { createNotification } from "../../config/adapters.js";

const notificationService = new NotificationService(createNotification(), studyRepository, userRepository, notificationRepository);

const reportService = new RadiologistReportService(
  studyRepository,
  reportRepository,
  auditLogRepository,
  notificationService,
);

const reportBodySchema = z.object({
  findings: z.string().min(1, "Findings are required"),
  notes: z.string().optional(),
});

const router = Router();

router.post(
  "/:studyId/draft",
  requireAuth,
  requireRole("RADIOLOGIST"),
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const input = reportBodySchema.parse(req.body) as { findings: string; notes?: string };
    const result = await reportService.saveDraft(studyId, user.userId, { findings: input.findings, notes: input.notes ?? null });
    ok(res, result);
  })
);

router.post(
  "/:studyId/submit",
  requireAuth,
  requireRole("RADIOLOGIST"),
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const input = reportBodySchema.parse(req.body) as { findings: string; notes?: string };
    const result = await reportService.submitReport(studyId, user.userId, { findings: input.findings, notes: input.notes ?? null });
    ok(res, result);
  })
);

router.get(
  "/:studyId/summary",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const summary = await reportService.getRadiologistReportSummary(studyId, user.userId, user.role);
    ok(res, summary);
  })
);

export default router;
