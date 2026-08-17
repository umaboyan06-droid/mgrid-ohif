export interface DicomPushResult {
  instanceId: string;
  seriesId: string;
  studyId?: string;
}

export interface DicomStorePort {
  push(filePath: string, studyId: string): Promise<DicomPushResult>;
}
