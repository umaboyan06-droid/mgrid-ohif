import { logger } from "../../shared/logger.js";
import type { AiServicePort, AiAnalysisResult, AiFinding } from "../../application/ports/ai-service.port.js";
import { InternalError } from "../../domain/errors/app-errors.js";

export interface AiServeRequest {
  studyId: string;
  patientId: string;
  patientName: string;
  modality: string;
  fileObjectKey: string;
  orthancInstanceId?: string;
  orthancSeriesId?: string;
  orthancStudyId?: string;
  callbackUrl: string;
}

export class AiServeAdapter implements AiServicePort {
  constructor(private readonly baseUrl: string) {}

  async analyze(studyId: string, fileObjectKey: string, modality: string): Promise<AiAnalysisResult> {
    logger.info({ studyId, fileObjectKey, modality, baseUrl: this.baseUrl }, "Calling AI serve adapter");

    const response = await fetch(`${this.baseUrl}/api/v1/ai/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        studyId,
        fileObjectKey,
        modality,
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      logger.error({ studyId, status: response.status, body: text }, "AI serve request failed");
      throw new InternalError(`AI service returned ${response.status}: ${text}`);
    }

    const body = await response.json() as { data?: { status: "success" | "error"; summary: string; findings: AiFinding[]; raw?: unknown }; };
    return body.data ?? (body as unknown as AiAnalysisResult);
  }

  async requestAsync(payload: AiServeRequest): Promise<void> {
    logger.info({ studyId: payload.studyId, baseUrl: this.baseUrl }, "Posting async AI request");

    const response = await fetch(`${this.baseUrl}/api/v1/ai/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new InternalError(`AI service returned ${response.status}: ${text}`);
    }
  }
}
