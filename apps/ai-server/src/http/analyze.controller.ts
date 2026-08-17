import { Router, Request, Response } from "express";
import { z } from "zod";
import { asyncHandler } from "../shared/middleware.js";
import { AiAnalysisService } from "../services/ai-analysis.service.js";
import type { AnalyzeJob } from "../domain/models.js";
import { logger } from "../shared/logger.js";

const analyzeJobSchema = z.object({
  studyId: z.string().min(1),
  patientId: z.string().min(1),
  patientName: z.string().min(1),
  modality: z.string().min(1),
  fileObjectKey: z.string().min(1),
  orthancInstanceId: z.string().optional(),
  orthancSeriesId: z.string().optional(),
  orthancStudyId: z.string().optional(),
  callbackUrl: z.string().optional(),
});

const aiService = new AiAnalysisService();
const router = Router();

router.post(
  "/analyze",
  asyncHandler(async (req: Request, res: Response) => {
    const input = analyzeJobSchema.parse(req.body);
    const job: AnalyzeJob = {
      studyId: input.studyId,
      patientId: input.patientId,
      patientName: input.patientName,
      modality: input.modality,
      fileObjectKey: input.fileObjectKey,
      orthancInstanceId: input.orthancInstanceId,
      orthancSeriesId: input.orthancSeriesId,
      orthancStudyId: input.orthancStudyId,
      callbackUrl: input.callbackUrl || "",
    };

    logger.info({ studyId: job.studyId }, "Received synchronous analyze request");

    const result = await aiService.analyze(job);

    res.status(200).json({
      success: true,
      data: {
        studyId: job.studyId,
        ...result,
      },
    });
  })
);

router.get(
  "/health",
  asyncHandler(async (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok" });
  })
);

export default router;
