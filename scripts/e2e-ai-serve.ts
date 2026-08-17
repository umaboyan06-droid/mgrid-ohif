import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import FormData from "form-data";

const BASE_URL = process.env.API_BASE_URL ?? "http://localhost:3000/api/v1";
const ADMIN_EMAIL = process.env.ADMIN_EMAIL ?? "admin@example.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin12345";
const PATIENT_ID = process.env.PATIENT_ID ?? "f31f09d1-4c94-4ee4-94d3-e4f266ac7efb";

interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: { message: string; code?: number };
}

async function request<T = unknown>(
  method: string,
  urlPath: string,
  options: { body?: unknown; token?: string; form?: FormData } = {}
): Promise<ApiResponse<T>> {
  const fetch = (await import("node-fetch")).default;
  const url = urlPath.startsWith("http") ? urlPath : `${BASE_URL}${urlPath}`;
  const headers: Record<string, string> = {};
  let body: FormData | string | undefined;

  if (options.token) {
    headers["Authorization"] = `Bearer ${options.token}`;
  }

  if (options.form) {
    body = options.form;
  } else if (options.body) {
    body = JSON.stringify(options.body);
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, { method, headers, body });
  const text = await res.text();
  try {
    return JSON.parse(text) as ApiResponse<T>;
  } catch {
    return { success: false, error: { message: text.slice(0, 200) } };
  }
}

async function main(): Promise<void> {
  console.log("Logging in as admin...");
  const login = await request<{ tokens: { accessToken: string } }>("/auth/login", {
    body: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  });
  if (!login.success || !login.data) {
    throw new Error(`Admin login failed: ${login.error?.message}`);
  }
  const token = login.data.tokens.accessToken;

  const tmpDir = path.resolve("/tmp/mini-shealth-e2e");
  fs.mkdirSync(tmpDir, { recursive: true });
  const dcmPath = path.join(tmpDir, `test-${randomUUID()}.dcm`);
  const file = Buffer.alloc(512, 0);
  // DICOM preamble + magic
  file.fill(0, 0, 128);
  file.write("DICM", 128);
  fs.writeFileSync(dcmPath, file);

  const form = new FormData();
  form.append("file", fs.createReadStream(dcmPath), { filename: "test.dcm", contentType: "application/dicom" });
  form.append("patientId", PATIENT_ID);
  form.append("modality", "CT");
  form.append("description", "End-to-end AI Serve test");

  console.log("Uploading DICOM study...");
  const upload = await request<{ study: { id: string } }>("/studies/upload", {
    token,
    form,
  });
  if (!upload.success || !upload.data) {
    throw new Error(`Upload failed: ${upload.error?.message}`);
  }
  const studyId = upload.data.study.id;
  console.log(`Study created: ${studyId}`);

  for (let i = 0; i < 40; i++) {
    const res = await request<{ status: string; aiStatus: string | null; aiFindings: unknown }>(
      `/studies/${studyId}`,
      { token }
    );
    if (!res.success || !res.data) {
      console.warn(`Poll ${i + 1} failed: ${res.error?.message}`);
    } else {
      const { status, aiStatus, aiFindings } = res.data;
      console.log(`Poll ${i + 1}: status=${status} aiStatus=${aiStatus} aiFindings=${JSON.stringify(aiFindings)}`);
      if (status === "AI_COMPLETE") {
        console.log("End-to-end workflow completed successfully.");
        return;
      }
      if (status === "FAILED") {
        throw new Error("Workflow failed: study transitioned to FAILED");
      }
    }
    await new Promise((r) => setTimeout(r, 2000));
  }

  throw new Error("Timed out waiting for AI_COMPLETE");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
