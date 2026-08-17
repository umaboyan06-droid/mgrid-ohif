import { Router, Request, Response } from "express";
import { requireAuth, requireRole } from "../auth/guards/jwt.guard.js";
import { asyncHandler } from "../../shared/middleware.js";
import { ok } from "../../shared/response.js";
import { manualAssignSchema } from "@mini-shealth/shared";
import { RadiologistAssignmentService } from "../../application/services/radiologist-assignment.service.js";
import { NotificationService } from "../../application/services/notification.service.js";
import { AssignmentSource } from "../../domain/enums/assignment-source.enum.js";
import { normalizeStudy } from "../studies/study.routes.js";
import { studyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import { userRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { jobRepository } from "../../infrastructure/database/repositories/job.repository.js";
import { auditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import { notificationRepository } from "../../infrastructure/database/repositories/notification.repository.js";
import { createNotification, createAssignmentStrategy } from "../../config/adapters.js";

const notificationService = new NotificationService(createNotification(), studyRepository, userRepository, notificationRepository);

const assignmentService = new RadiologistAssignmentService(
  studyRepository,
  userRepository,
  jobRepository,
  auditLogRepository,
  notificationService,
  createAssignmentStrategy(),
);

const router = Router();

router.get(
  "/",
  requireAuth,
  requireRole("ADMIN", "RADIOLOGIST"),
  asyncHandler(async (req: Request, res: Response) => {
    const radiologists = await userRepository.findManyByRole("RADIOLOGIST");
    const data = radiologists.map((r) => ({ id: r.id, email: r.email, fullName: r.fullName, role: r.role }));
    if (req.user!.role === "RADIOLOGIST") {
      const me = data.find((r) => r.id === req.user!.userId);
      ok(res, me ? [me] : []);
      return;
    }
    ok(res, data);
  })
);

router.get(
  "/queue",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (req: Request, res: Response) => {
    const limit = Math.min(Number(req.query.limit ?? 50), 200);
    const studies = await assignmentService.getAssignmentQueue(limit);
    ok(res, studies.map(normalizeStudy));
  })
);

router.post(
  "/:studyId/auto",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const result = await assignmentService.assign(studyId, AssignmentSource.MANUAL, user.userId);
    ok(res, result);
  })
);

router.post(
  "/:studyId/assign",
  requireAuth,
  requireRole("ADMIN"),
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const input = manualAssignSchema.parse(req.body);
    const result = await assignmentService.assignManual(studyId, input.radiologistId, user.userId);
    ok(res, result);
  })
);

router.post(
  "/:studyId/accept",
  requireAuth,
  requireRole("RADIOLOGIST"),
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const result = await assignmentService.acceptAssignment(studyId, user.userId);
    ok(res, result);
  })
);

router.post(
  "/:studyId/reject",
  requireAuth,
  requireRole("RADIOLOGIST"),
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const user = req.user!;
    const reason = typeof req.body.reason === "string" ? req.body.reason : undefined;
    const result = await assignmentService.rejectAssignment(studyId, user.userId, reason);
    ok(res, result);
  })
);

router.get(
  "/worklist",
  requireAuth,
  requireRole("RADIOLOGIST"),
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const limit = Math.min(Number(req.query.limit ?? 100), 200);
    const studies = await assignmentService.getRadiologistQueue(user.userId, limit);
    ok(res, studies.map(normalizeStudy));
  })
);

export default router;
