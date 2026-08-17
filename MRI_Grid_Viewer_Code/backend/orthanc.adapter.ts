import * as fs from "node:fs/promises";
import * as path from "node:path";
import { env } from "../../config/env.js";
import { logger } from "../../shared/logger.js";
import type { DicomStorePort, DicomPushResult } from "../../application/ports/dicom-store.port.js";
import { InternalError } from "../../domain/errors/app-errors.js";

export class OrthancAdapter implements DicomStorePort {
  private readonly baseUrl: string;
  private readonly authHeader: string;

  constructor(
    baseUrl: string = env.ORTHANC_URL,
    username: string = env.ORTHANC_USERNAME,
    password: string = env.ORTHANC_PASSWORD,
  ) {
    this.baseUrl = baseUrl.replace(/\/$/, "");
    this.authHeader =
      username || password ? `Basic ${Buffer.from(`${username}:${password}`).toString("base64")}` : "";
  }

  async push(filePath: string, studyId: string): Promise<DicomPushResult> {
    // filePath is the storage key (e.g. "dicom/<uuid>-name.dcm"). Resolve it
    // against the configured local storage directory so Orthanc can read the file.
    const resolvedPath = path.isAbsolute(filePath) ? filePath : path.resolve(env.STORAGE_LOCAL_DIR, filePath);
    const buffer = await fs.readFile(resolvedPath);
    const url = `${this.baseUrl}/instances`;

    logger.info({ studyId, url, size: buffer.length }, "Pushing DICOM instance to Orthanc");

    const headers: Record<string, string> = {
      "Content-Type": "application/dicom",
    };
    if (this.authHeader) {
      headers.Authorization = this.authHeader;
    }

    const response = await fetch(url, {
      method: "POST",
      headers,
      body: buffer,
    });

    const text = await response.text();

    if (!response.ok) {
      logger.error({ studyId, status: response.status, body: text }, "Orthanc push failed");
      throw new InternalError(`Orthanc rejected the DICOM file: ${response.status} ${text}`);
    }

    let result: Record<string, unknown>;
    try {
      result = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new InternalError(`Orthanc returned non-JSON response: ${text}`);
    }

    const instanceId = String(result.ID ?? result.id ?? "");
    const seriesId = String(result.ParentSeries ?? result.parentSeries ?? "");
    const parentStudyId = String(result.ParentStudy ?? result.parentStudy ?? "");

    if (!instanceId) {
      throw new InternalError("Orthanc response did not include an instance ID");
    }

    logger.info({ studyId, instanceId, seriesId, parentStudyId }, "DICOM instance stored in Orthanc");

    return {
      instanceId,
      seriesId,
      studyId: parentStudyId || undefined,
    };
  }
}
