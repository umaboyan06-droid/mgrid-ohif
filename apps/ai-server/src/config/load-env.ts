import * as path from "node:path";
import * as fs from "node:fs";

const envPath = path.resolve(process.cwd(), "..", "..", ".env.local");
if (fs.existsSync(envPath)) {
  const envFile = fs.readFileSync(envPath, "utf-8");
  for (const line of envFile.split("\n")) {
    const [key, ...rest] = line.split("=");
    if (!key || rest.length === 0) continue;
    const value = rest.join("=").trim();
    if (value) process.env[key.trim()] = value;
  }
}

export {};
