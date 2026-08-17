import fs from "fs/promises";
import path from "path";
import { env } from "../../config/env.js";
import type { FileStoragePort, StorageResult } from "../../application/ports/file-storage.port.js";
import crypto from "crypto";

export class LocalStorageAdapter implements FileStoragePort {
  private readonly baseDir: string;

  constructor(baseDir: string = env.STORAGE_LOCAL_DIR) {
    this.baseDir = baseDir;
  }

  async store(file: { path: string; originalName: string; mimetype: string; size: number }): Promise<StorageResult> {
    const dir = path.join(this.baseDir, "dicom");
    await fs.mkdir(dir, { recursive: true });
    const key = `dicom/${crypto.randomUUID()}-${file.originalName}`;
    const dest = path.join(this.baseDir, key);
    await fs.copyFile(file.path, dest);
    return { key, size: file.size, contentType: file.mimetype };
  }

  async getSignedUrl(key: string): Promise<string> {
    return `file://${path.resolve(this.baseDir, key)}`;
  }

  async delete(key: string): Promise<void> {
    await fs.unlink(path.join(this.baseDir, key)).catch(() => {});
  }
}
