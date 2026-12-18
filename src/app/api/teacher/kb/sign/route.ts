import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { readJson, jsonError } from "@/lib/http";
import { SUPPORTED_EXTENSIONS, extensionOf } from "@/lib/ingest/extract";

const MAX_BYTES = 100 * 1024 * 1024;

const Body = z.object({
  files: z.array(z.object({ name: z.string().min(1).max(200), size: z.number().int().positive() })).min(1).max(20),
});

function safeName(name: string) {
  return name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(0, 120);
}

/**
 * Step 1 of an upload: check the files and hand the browser one-time upload links.
 * Files go straight from the browser to storage, so large PDFs never pass through the app server
 * (which has a small request size limit on hosting like Vercel).
 */
export async function POST(req: Request) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;

  const out = [];
  for (const f of parsed.data.files) {
    const ext = extensionOf(f.name);
    if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
      return jsonError(`"${f.name}" is not supported. Use PDF, DOCX, PPTX, TXT or MD.`);
    }
    if (f.size > MAX_BYTES) return jsonError(`"${f.name}" is larger than 100 MB.`);
    const path = `${randomUUID()}/${safeName(f.name)}`;
    const { data, error } = await admin().storage.from("kb-documents").createSignedUploadUrl(path);
    if (error || !data) return jsonError(error?.message ?? "Could not prepare the upload.", 500);
    out.push({ name: f.name, path, token: data.token });
  }
  return NextResponse.json({ uploads: out });
}
