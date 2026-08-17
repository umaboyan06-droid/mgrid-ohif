export interface AiJobPayload {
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

export interface AiPublisherPort {
  publish(job: AiJobPayload): Promise<void>;
}
