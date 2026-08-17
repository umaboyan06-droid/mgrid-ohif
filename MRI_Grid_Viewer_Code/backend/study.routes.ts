import { Router, Request, Response } from "express";
import multer from "multer";
import { requireAuth, requireRole } from "../auth/guards/jwt.guard.js";
import { asyncHandler } from "../../shared/middleware.js";
import { ok, created, noContent } from "../../shared/response.js";
import { logger } from "../../shared/logger.js";
import { BadRequestError, ForbiddenError, NotFoundError } from "../../domain/errors/app-errors.js";
import { uploadStudySchema, studyResponseSchema } from "@mini-shealth/shared";
import { StudyService } from "./study.service.js";
import { studyRepository } from "../../infrastructure/database/repositories/study.repository.js";
import { reportRepository } from "../../infrastructure/database/repositories/report.repository.js";
import { jobRepository } from "../../infrastructure/database/repositories/job.repository.js";
import { auditLogRepository } from "../../infrastructure/database/repositories/audit-log.repository.js";
import { userRepository } from "../../infrastructure/database/repositories/user.repository.js";
import { notificationRepository } from "../../infrastructure/database/repositories/notification.repository.js";
import { createFileStorage, createDicomStore, createMessageQueue, createAiService, createNotification, createAssignmentStrategy } from "../../config/adapters.js";
import { AiJobPublisher } from "../../application/services/ai-publisher.service.js";
import { NotificationService } from "../../application/services/notification.service.js";
import { RadiologistAssignmentService } from "../../application/services/radiologist-assignment.service.js";
import { AssignmentSource } from "../../domain/enums/assignment-source.enum.js";
import { z } from "zod";

const upload = multer({
  dest: "./uploads/tmp",
  limits: { fileSize: 100 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    const allowed = ["application/dicom", "application/octet-stream"];
    const ext = file.originalname.toLowerCase();
    const isDicom = allowed.includes(file.mimetype) || ext.endsWith(".dcm") || ext.endsWith(".dicom");
    if (isDicom) {
      callback(null, true);
    } else {
      callback(new BadRequestError("Only DICOM files (.dcm, .dicom) are allowed"));
    }
  },
});

const notificationService = new NotificationService(createNotification(), studyRepository, userRepository, notificationRepository);

const studyService = new StudyService(
  studyRepository,
  jobRepository,
  auditLogRepository,
  userRepository,
  createFileStorage(),
  createDicomStore(),
  new AiJobPublisher(createMessageQueue(), createAiService()),
);

const assignmentService = new RadiologistAssignmentService(
  studyRepository,
  userRepository,
  jobRepository,
  auditLogRepository,
  notificationService,
  createAssignmentStrategy(),
);

const submitReportSchema = z.object({
  findings: z.string().min(1, "Findings are required"),
  notes: z.string().optional(),
});

const router = Router();

function validateMultipartBody<T>(schema: z.ZodSchema<T>, body: Record<string, unknown>): T {
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new BadRequestError(result.error.errors.map((e) => e.message).join("; "));
  }
  return result.data;
}

function normalizeStudy(study: {
  id: string;
  patientId: string;
  patientName: string;
  uploaderId: string;
  uploader?: { id: string; email: string; fullName: string; role: string };
  patient?: { email: string; fullName: string };
  radiologist?: { id: string; email: string; fullName: string } | null;
  radiologistId: string | null;
  assignedRadiologistName?: string | null;
  fileObjectKey: string;
  fileName: string;
  fileSize: number;
  modality: string;
  description: string | null;
  status: string;
  orthancInstanceId: string | null;
  orthancSeriesId: string | null;
  aiStatus: string | null;
  aiFindings: unknown;
  aiProcessingStartedAt: Date | null;
  aiCompletedAt: Date | null;
  radiologistReviewStartedAt: Date | null;
  assignmentStatus: "PENDING" | "ACCEPTED" | "REJECTED";
  assignmentAcceptedAt: Date | null;
  assignmentRejectedAt: Date | null;
  assignmentSource: string | null;
  assignmentRequestedAt: Date | null;
  assignmentFailureReason: string | null;
  reportGeneratedAt: Date | null;
  failedReason: string | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return studyResponseSchema.parse({
    ...study,
    patientName: study.patient?.fullName ?? study.patientName,
    uploaderName: study.uploader?.fullName ?? "",
    uploaderRole: study.uploader?.role ?? "PATIENT",
    assignedRadiologistName: study.radiologist?.fullName ?? study.assignedRadiologistName ?? null,
    aiFindings: study.aiFindings ?? null,
    aiProcessingStartedAt: study.aiProcessingStartedAt?.toISOString() ?? null,
    aiCompletedAt: study.aiCompletedAt?.toISOString() ?? null,
    radiologistReviewStartedAt: study.radiologistReviewStartedAt?.toISOString() ?? null,
    assignmentStatus: study.assignmentStatus,
    assignmentAcceptedAt: study.assignmentAcceptedAt?.toISOString() ?? null,
    assignmentRejectedAt: study.assignmentRejectedAt?.toISOString() ?? null,
    assignmentSource: study.assignmentSource ?? null,
    assignmentRequestedAt: study.assignmentRequestedAt?.toISOString() ?? null,
    assignmentFailureReason: study.assignmentFailureReason ?? null,
    reportGeneratedAt: study.reportGeneratedAt?.toISOString() ?? null,
    failedReason: study.failedReason ?? null,
    createdAt: study.createdAt.toISOString(),
    updatedAt: study.updatedAt.toISOString(),
  });
}

export { normalizeStudy };

router.post(
  "/upload",
  requireAuth,
  upload.single("file"),
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    if (!req.file) {
      throw new BadRequestError("DICOM file is required");
    }

    const body = validateMultipartBody(uploadStudySchema, {
      patientId: req.body.patientId,
      modality: req.body.modality,
      description: req.body.description,
    });

    const patient = await studyService.getPatientForUploader(user.userId, user.role, body.patientId);

    const result = await studyService.upload({
      patientId: body.patientId,
      patientName: patient.fullName,
      uploaderId: user.userId,
      uploaderRole: user.role,
      modality: body.modality,
      description: body.description ?? null,
      file: {
        path: req.file.path,
        originalName: req.file.originalname,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
    });

    created(res, {
      study: normalizeStudy(result.study),
      orthancInstanceId: result.orthancInstanceId,
      orthancSeriesId: result.orthancSeriesId,
      queued: result.queued,
    });
  })
);

router.get(
  "/",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studies = await studyService.listVisibleTo(user.userId, user.role);
    ok(res, studies.map(normalizeStudy));
  })
);

router.get(
  "/:studyId",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const study = await studyService.getById(studyId, user.userId, user.role);
    ok(res, normalizeStudy(study));
  })
);

router.delete(
  "/:studyId",
  requireAuth,
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    await studyService.delete(studyId, user.userId, user.role);
    noContent(res);
  })
);


router.post(
  "/:studyId/report",
  requireAuth,
  requireRole("RADIOLOGIST", "ADMIN"),
  asyncHandler(async (req: Request, res: Response) => {
    const user = req.user!;
    const studyId = Array.isArray(req.params.studyId) ? req.params.studyId[0] : req.params.studyId;
    const input = submitReportSchema.parse(req.body);

    const study = await studyRepository.findById(studyId);
    if (!study) {
      throw new NotFoundError("Study not found");
    }
    if (user.role === "RADIOLOGIST" && study.radiologistId !== user.userId) {
      throw new ForbiddenError("Study is not assigned to you");
    }

    await reportRepository.create({
      studyId,
      radiologistId: user.userId,
      findings: input.findings,
      notes: input.notes ?? null,
    });

    await studyRepository.updateStatus(studyId, "REPORT_GENERATED", {
      reportGeneratedAt: new Date(),
    });

    await auditLogRepository.create({
      userId: user.userId,
      studyId,
      action: "REPORT_SUBMITTED",
      metadata: { findingsLength: input.findings.length },
    });

    if (study.patientId) {
      await notificationService.notifyPatientReportReady({
        studyId,
        patientId: study.patientId,
        reportSummary: input.findings.slice(0, 200),
      }).catch((err) => logger.error({ error: err instanceof Error ? err.message : String(err), studyId }, "Failed to notify patient of report"));
    }

    ok(res, { success: true, studyId, status: "REPORT_GENERATED" });
  })
);

export default router;
