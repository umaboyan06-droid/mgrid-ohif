export interface AiFinding {
  label: string;
  confidence: number;
  boundingBox?: [number, number, number, number];
}

export interface AiAnalysisResult {
  status: "success" | "error";
  summary: string;
  findings: AiFinding[];
  raw?: unknown;
}

export interface AiServicePort {
  analyze(studyId: string, fileObjectKey: string, modality: string): Promise<AiAnalysisResult>;
}
