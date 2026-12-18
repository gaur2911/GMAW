/**
 * Loads .env.local (then .env) for command-line scripts. Import this FIRST in every script.
 * Next.js does this by itself for the web app; scripts run outside Next.js and need it.
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

for (const name of [".env.local", ".env"]) {
  const file = path.join(process.cwd(), name);
  if (fs.existsSync(file)) dotenv.config({ path: file, override: false, quiet: true });
}

export function need(...names: string[]) {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length) {
    console.error(`Missing environment variable(s): ${missing.join(", ")}. Fill them in .env.local (see .env.example).`);
    process.exit(1);
  }
}
