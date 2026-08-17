import { Router, Request, Response } from "express";
import { requireAuth, requireRole } from "../auth/guards/jwt.guard.js";
import { asyncHandler } from "../../shared/middleware.js";
import { ok } from "../../shared/response.js";
import { AdminDashboardService } from "../../application/services/admin-dashboard.service.js";
import { studyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import { userRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { reportRepository } from "../../infrastructure/database/repositories/report.repository.js";
import { auditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import { notificationRepository } from "../../infrastructure/database/repositories/notification.repository.js";

const dashboardService = new AdminDashboardService(studyRepository, userRepository, reportRepository, auditLogRepository);

const router = Router();

router.get(
  "/assignments/dashboard",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (_req: Request, res: Response) => {
    const dashboard = await dashboardService.getDashboard();
    ok(res, dashboard);
  })
);

router.get(
  "/notifications",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const limit = Math.min(Number(req.query.limit ?? 50), 200);
    const notifications = await notificationRepository.findByUserId(user.userId, limit);
    ok(res, notifications);
  })
);

router.post(
  "/notifications/:id/read",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const notification = await notificationRepository.markRead(id, user.userId);
    ok(res, { success: true, updated: !!notification });
  })
);

router.post(
  "/notifications/read-all",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const count = await notificationRepository.markAllRead(user.userId);
    ok(res, { success: true, count });
  })
);

export default router;
