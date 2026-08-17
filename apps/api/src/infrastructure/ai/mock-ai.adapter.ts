import { env } from "../../config/env.js";
import { logger } from "../../shared/logger.js";
import type { AiServicePort, AiAnalysisResult, AiFinding } from "../../application/ports/ai-service.port.js";

const MODALITY_MODELS: Record<string, string> = {
  CT: "yolo-chest-ct-v2",
  MR: "yolo-mri-v1",
  XR: "yolo-chest-xray-v3",
  US: "yolo-ultrasound-v1",
  CR: "yolo-chest-xray-v3",
  DX: "yolo-chest-xray-v3",
  NM: "yolo-nuclear-v1",
  PT: "yolo-pet-ct-v1",
  RF: "yolo-fluoroscopy-v1",
};

const MODALITY_FINDINGS: Record<string, AiFinding[]> = {
  CT: [
    { label: "nodule", confidence: 0.92, boundingBox: [120, 180, 64, 64] },
    { label: "consolidation", confidence: 0.78, boundingBox: [240, 220, 96, 96] },
  ],
  MR: [{ label: "white_matter_hyperintensity", confidence: 0.85, boundingBox: [180, 140, 48, 48] }],
  XR: [
    { label: "opacity", confidence: 0.88, boundingBox: [200, 160, 80, 80] },
    { label: "fracture", confidence: 0.71, boundingBox: [320, 340, 40, 40] },
  ],
  US: [{ label: "cyst", confidence: 0.83, boundingBox: [150, 120, 70, 70] }],
  CR: [{ label: "opacity", confidence: 0.86, boundingBox: [210, 170, 76, 76] }],
  DX: [{ label: "opacity", confidence: 0.86, boundingBox: [210, 170, 76, 76] }],
  NM: [{ label: "uptake_abnormality", confidence: 0.75, boundingBox: [180, 180, 60, 60] }],
  PT: [{ label: "metabolic_lesion", confidence: 0.81, boundingBox: [190, 190, 55, 55] }],
  RF: [{ label: "contrast_filling_defect", confidence: 0.74, boundingBox: [170, 200, 50, 50] }],
};

const SUMMARIES: Record<string, string> = {
  CT: "Chest CT shows a pulmonary nodule and an area of consolidation; clinical correlation recommended.",
  MR: "Brain MRI reveals a white matter hyperintensity; consider follow-up imaging.",
  XR: "Chest X-ray demonstrates opacity and a possible fracture; review for trauma and infection.",
  US: "Ultrasound study reveals a simple cyst; no immediate intervention indicated.",
  CR: "Computed radiography shows an opacity; correlate with symptoms.",
  DX: "Digital radiography shows an opacity; correlate with symptoms.",
  NM: "Nuclear medicine study shows an abnormal uptake focus; correlate with clinical context.",
  PT: "PET-CT reveals a hypermetabolic lesion; further workup advised.",
  RF: "Fluoroscopy study suggests a contrast filling defect; confirm with dedicated imaging.",
};

export class MockAiAdapter implements AiServicePort {
  async analyze(studyId: string, fileObjectKey: string, modality: string): Promise<AiAnalysisResult> {
    const normalized = modality.toUpperCase();
    const model = MODALITY_MODELS[normalized] ?? "yolo-general-v1";

    logger.info({ studyId, fileObjectKey, modality: normalized, model }, "Mock AI analysis started");

    await this.simulateLatency(500, 1500);

    const findings = MODALITY_FINDINGS[normalized] ?? [
      { label: "unspecified_finding", confidence: 0.6, boundingBox: [100, 100, 50, 50] },
    ];
    const summary = SUMMARIES[normalized] ?? `AI analysis for ${normalized} completed with no specific summary available.`;

    return {
      status: "success",
      summary,
      findings,
      raw: {
        model,
        modality: normalized,
        inferenceTimeMs: Math.floor(Math.random() * 400) + 200,
      },
    };
  }

  private simulateLatency(minMs: number, maxMs: number): Promise<void> {
    const ms = Math.floor(Math.random() * (maxMs - minMs + 1)) + minMs;
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
