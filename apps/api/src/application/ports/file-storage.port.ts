export interface StorageResult {
  key: string;
  size: number;
  contentType: string;
}

export interface FileStoragePort {
  store(file: { path: string; originalName: string; mimetype: string; size: number }): Promise<StorageResult>;
  getSignedUrl(key: string): Promise<string>;
  delete(key: string): Promise<void>;
}
