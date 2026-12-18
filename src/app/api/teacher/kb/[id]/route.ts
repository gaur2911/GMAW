import { NextResponse, after } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { readJson, jsonError } from "@/lib/http";
import { enqueueCourseGeneration, enqueueJob, runWorkerTick } from "@/lib/jobs";
import { archiveAddonsForDocument, restoreAddonsForDocument } from "@/lib/course/addon";

export const maxDuration = 300;

const Body = z.object({
  title: z.string().min(1).max(200).optional(),
  tags: z.array(z.string().max(40)).max(12).optional(),
  scope_notes: z.string().max(1000).nullish(),
  visibility: z.enum(["students", "hidden"]).optional(),
  redact_credentials: z.boolean().optional(),
  action: z.enum(["retry", "reprocess"]).optional(),
});

/** Edit document settings, or retry / reprocess it. Reprocessing rebuilds the chunks (for example after changing the redaction toggle). */
export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const { action, ...fields } = parsed.data;
  const db = admin();

  const { data: doc } = await db.from("documents").select("id, visibility, is_core").eq("id", id).maybeSingle();
  if (!doc) return jsonError("Document not found.", 404);
  // A document of the default course stays available to the tutor and the course.
  if (doc.is_core && fields.visibility === "hidden") return jsonError("This document is part of the default course and cannot be hidden.", 409);

  if (Object.keys(fields).length > 0) {
    const { error } = await db.from("documents").update({ ...fields, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return jsonError(error.message, 500);
    // Hiding a document hides its add-on lessons (nothing is deleted). Showing it again brings them back,
    // or writes them if they were never made. The default course is not affected either way.
    if (fields.visibility && fields.visibility !== doc.visibility && !doc.is_core) {
      if (fields.visibility === "hidden") await archiveAddonsForDocument(id);
      else if (!(await restoreAddonsForDocument(id))) {
        await db.from("documents").update({ addon_status: null, addon_note: null }).eq("id", id);
        await enqueueCourseGeneration("document shown again");
      }
    }
  }

  if (action) {
    await db.from("chunks").delete().eq("document_id", id);
    await db.from("documents").update({ status: "queued", status_detail: null, chunk_count: 0, redaction_count: 0, updated_at: new Date().toISOString() }).eq("id", id);
    await db.from("jobs").delete().eq("document_id", id).in("status", ["failed", "queued"]);
    await enqueueJob("ingest_document", {}, id);
    after(() => runWorkerTick());
  }
  return NextResponse.json({ ok: true });
}

/**
 * Deletes the document. The search index updates automatically (its chunks go with it). Documents of the default
 * course cannot be deleted. For an uploaded document, its add-on lessons are hidden, not deleted, so student
 * progress and research data on them are kept.
 */
export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const db = admin();
  const { data: doc } = await db.from("documents").select("file_path, is_core").eq("id", id).maybeSingle();
  if (!doc) return jsonError("Document not found.", 404);
  if (doc.is_core) return jsonError("This document is part of the default course and cannot be deleted.", 409);
  await archiveAddonsForDocument(id);
  await db.storage.from("kb-documents").remove([doc.file_path as string]);
  const { error } = await db.from("documents").delete().eq("id", id);
  if (error) return jsonError(error.message, 500);
  return NextResponse.json({ ok: true });
}
