import { NextResponse, after } from "next/server";
import { archiveAddonsForDocument } from "@/lib/course/addon";
import { isReferenceFilename } from "@/lib/course/default/core";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { readJson, jsonError } from "@/lib/http";
import { enqueueJob, runWorkerTick } from "@/lib/jobs";

export const maxDuration = 300;

const Body = z.object({
  items: z
    .array(
      z.object({
        path: z.string().min(3).max(300),
        name: z.string().min(1).max(200),
        size: z.number().int().nonnegative(),
        mime: z.string().max(120).nullish(),
        replaceId: z.string().uuid().nullish(),
      }),
    )
    .min(1)
    .max(20),
});

/** Step 2 of an upload: the file is in storage, so create the document record and queue its processing. */
export async function POST(req: Request) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const db = admin();

  const created: string[] = [];
  for (const item of parsed.data.items) {
    // The upload must really exist (it was uploaded straight from the browser).
    const folder = item.path.split("/")[0];
    const file = item.path.split("/").slice(1).join("/");
    const { data: found } = await db.storage.from("kb-documents").list(folder, { search: file, limit: 5 });
    if (!found || !found.some((f) => f.name === file)) return jsonError(`"${item.name}" did not finish uploading. Please try again.`);

    const title = item.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim() || item.name;

    if (item.replaceId) {
      const { data: old } = await db.from("documents").select("file_path, is_core").eq("id", item.replaceId).maybeSingle();
      if (!old) return jsonError("The document to replace no longer exists.");
      if (old.is_core) return jsonError("This document is part of the default course and cannot be replaced. Upload the new file as a separate document to add lessons.", 409);
      // The old add-on lessons were written from the old file: hide them, and new ones are written once the new file is ready.
      await archiveAddonsForDocument(item.replaceId);
      await db.from("chunks").delete().eq("document_id", item.replaceId);
      await db.storage.from("kb-documents").remove([old.file_path as string]);
      await db
        .from("documents")
        .update({
          file_path: item.path,
          original_filename: item.name,
          mime_type: item.mime ?? null,
          size_bytes: item.size,
          status: "queued",
          addon_status: null,
          addon_note: null,
          status_detail: null,
          chunk_count: 0,
          redaction_count: 0,
          page_count: null,
          updated_at: new Date().toISOString(),
        })
        .eq("id", item.replaceId);
      await enqueueJob("ingest_document", {}, item.replaceId);
      created.push(item.replaceId);
      continue;
    }

    const { data: doc, error } = await db
      .from("documents")
      .insert({
        title,
        original_filename: item.name,
        file_path: item.path,
        mime_type: item.mime ?? null,
        size_bytes: item.size,
        uploaded_by: auth.session.userId,
        // A reference document of the default course is recognised by its file name.
        is_core: isReferenceFilename(item.name),
      })
      .select("id")
      .single();
    if (error) return jsonError(error.message, 500);
    await enqueueJob("ingest_document", {}, doc.id as string);
    created.push(doc.id as string);
  }

  after(() => runWorkerTick());
  return NextResponse.json({ ids: created });
}
