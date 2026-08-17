import { Router, Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../../shared/middleware.js";
import { ok } from "../../shared/response.js";
import { BadRequestError } from "../../domain/errors/app-errors.js";
import { logger } from "../../shared/logger.js";
import { studyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import { jobRepository } from "../../infrastructure/database/repositories/job.repository.js";
import { userRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { auditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import { RadiologistAssignmentService } from "../../application/services/radiologist-assignment.service.js";
import { NotificationService } from "../../application/services/notification.service.js";
import { AssignmentSource } from "../../domain/enums/assignment-source.enum.js";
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

const aiCallbackSchema = z.object({
  studyId: z.string().min(1),
  status: z.enum(["success", "error"]),
  summary: z.string().default(""),
  findings: z
    .array(
      z.object({
        label: z.string(),
        confidence: z.number(),
        boundingBox: z.tuple([z.number(), z.number(), z.number(), z.number()]).optional(),
      })
    )
    .default([]),
  raw: z.any().optional(),
});

const router = Router();

router.post(
  "/ai/:studyId",
  asyncHandler(async (req: Request, res: Response) => {
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const input = aiCallbackSchema.safeParse({ ...req.body, studyId });
    if (!input.success) {
      throw new BadRequestError(input.error.errors.map((e) => e.message).join("; "));
    }

    const study = await studyRepository.findById(studyId);
    if (!study) {
      throw new BadRequestError("Study not found");
    }

    if (input.data.status === "error") {
      await studyRepository.updateStatus(studyId, "FAILED", {
        failedReason: input.data.summary || "AI analysis reported an error",
      });
      await jobRepository.create({
        studyId,
        type: "AI_PROCESS",
        payload: req.body,
        result: null,
        errorMessage: input.data.summary || "AI analysis error",
        maxAttempts: 3,
        startedAt: null,
        completedAt: null,
      });
      logger.warn({ studyId }, "AI callback reported error");
      ok(res, { received: true, studyId, status: "failed" });
      return;
    }

    if (study.status === "QUEUED" || study.status === "AI_PROCESSING") {
      await studyRepository.updateStatus(studyId, "AI_COMPLETE", {
        aiStatus: "completed",
        aiFindings: {
          summary: input.data.summary,
          findings: input.data.findings,
          raw: input.data.raw,
        } as never,
        aiCompletedAt: new Date(),
        assignmentStatus: "PENDING",
      });
    } else {
      logger.warn({ studyId, status: study.status }, "AI callback received for study in unexpected state");
    }

    const assignment = await assignmentService.assign(studyId, AssignmentSource.AI_CALLBACK, study.uploaderId);

    await jobRepository.create({
      studyId,
      type: "AI_PROCESS",
      payload: req.body,
      result: {
        summary: input.data.summary,
        findings: input.data.findings,
        raw: input.data.raw,
      } as never,
      errorMessage: null,
      maxAttempts: 3,
      startedAt: study.aiProcessingStartedAt ?? new Date(),
      completedAt: new Date(),
    });

    await auditLogRepository.create({
      userId: study.uploaderId,
      studyId,
      action: "AI_COMPLETE",
      metadata: {
        summary: input.data.summary,
        findingCount: input.data.findings.length,
        assignedRadiologistId: assignment.radiologistId,
        assignmentSource: assignment.source,
      },
    });

    ok(res, { received: true, studyId, status: assignment.assigned ? "radiologist_review" : "ai_complete" });
  })
);

export default router;
