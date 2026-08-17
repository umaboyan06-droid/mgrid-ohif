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

export interface AnalyzeJob {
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
