import { z } from "zod";

export const roleSchema = z.enum(["PATIENT", "DOCTOR", "RADIOLOGIST", "ADMIN"]);

export const studyStatusSchema = z.enum([
  "CREATED",
  "QUEUED",
  "AI_PROCESSING",
  "AI_COMPLETE",
  "RADIOLOGIST_REVIEW",
  "REPORT_GENERATED",
  "FAILED",
]);

export const jobStatusSchema = z.enum([
  "PENDING",
  "RUNNING",
  "COMPLETED",
  "FAILED",
  "RETRYING",
]);

export const jobTypeSchema = z.enum([
  "ORTHANC_PUSH",
  "QUEUE_PUBLISH",
  "AI_PROCESS",
  "CALLBACK_PROCESS",
  "RADIOLOGIST_ASSIGN",
]);

export const apiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z
    .object({
      message: z.string(),
      code: z.number(),
    })
    .optional(),
});
