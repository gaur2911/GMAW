import { admin } from "@/lib/supabase/admin";
import { extractDocument } from "@/lib/ingest/extract";
import { chunkPages } from "@/lib/ingest/chunk";
import { redactCredentials, isAdminOnly } from "@/lib/ingest/redact";
import { getEmbeddingProvider, toPgVector } from "@/lib/embeddings";
import { enqueueCourseGeneration, FatalJobError, type Job, type JobCtx, type JobResult } from "@/lib/jobs";

/**
 * Document ingestion: file -> text -> redact secrets -> chunks -> embeddings -> ready.
 *
 * Resumable: chunks are saved first (without vectors), then vectors are added in small
 * batches. If time runs out, the job goes back in the queue and continues with the chunks
 * that still have no vector.
 */

async function setDoc(id: string, patch: Record<string, unknown>) {
  await admin()
    .from("documents")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", id);
}

export async function ingestDocumentJob(job: Job, ctx: JobCtx): Promise<JobResult> {
  const db = admin();
  const docId = job.document_id;
  if (!docId) throw new FatalJobError("Job has no document.");

  const { data: doc } = await db.from("documents").select("*").eq("id", docId).maybeSingle();
  if (!doc) return { done: true, message: "Document was removed." };

  // ---- Phase 1: extract, redact, chunk (only when no chunks exist yet) ----
  const { count: existing } = await db.from("chunks").select("id", { count: "exact", head: true }).eq("document_id", docId);
  if (!existing) {
    await setDoc(docId, { status: "extracting", status_detail: null });
    const { data: file, error: dlError } = await db.storage.from("kb-documents").download(doc.file_path);
    if (dlError || !file) throw new Error(`Could not read the uploaded file: ${dlError?.message ?? "not found"}`);
    const buf = Buffer.from(await file.arrayBuffer());

    let extracted;
    try {
      extracted = await extractDocument(buf, doc.original_filename);
    } catch (e) {
      throw new FatalJobError(e instanceof Error ? e.message : String(e));
    }

    await setDoc(docId, { status: "chunking", page_count: extracted.pageCount });

    let redactions = 0;
    const pages = extracted.pages.map((p) => {
      if (!doc.redact_credentials) return p;
      const r = redactCredentials(p.text);
      redactions += r.count;
      return { ...p, text: r.text };
    });

    const chunks = chunkPages(pages);
    if (chunks.length === 0) throw new FatalJobError("No readable text was found in this file.");

    const rows = chunks.map((c) => ({
      document_id: docId,
      chunk_index: c.index,
      content: c.content,
      section_title: c.sectionTitle,
      page: c.page,
      token_estimate: c.tokenEstimate,
      admin_only: isAdminOnly(c.content, c.sectionTitle),
    }));
    for (let i = 0; i < rows.length; i += 100) {
      const { error } = await db.from("chunks").insert(rows.slice(i, i + 100));
      if (error) throw new Error(`Saving chunks failed: ${error.message}`);
    }
    await setDoc(docId, {
      chunk_count: rows.length,
      redaction_count: redactions,
      status: "embedding",
      status_detail: extracted.warnings.length ? extracted.warnings.join(" ") : null,
    });
  }

  // ---- Phase 2: embeddings ----
  const provider = getEmbeddingProvider();
  if (provider) {
    await setDoc(docId, { status: "embedding" });
    for (;;) {
      if (ctx.timeLeft() < 30_000) {
        const { count: total } = await db.from("chunks").select("id", { count: "exact", head: true }).eq("document_id", docId);
        const { count: pending } = await db.from("chunks").select("id", { count: "exact", head: true }).eq("document_id", docId).is("embedding", null);
        const done = (total ?? 0) - (pending ?? 0);
        return { done: false, progress: total ? Math.round(30 + (done / total) * 65) : 50, message: "Creating search index" };
      }
      const { data: batch } = await db
        .from("chunks")
        .select("id, content")
        .eq("document_id", docId)
        .is("embedding", null)
        .order("chunk_index")
        .limit(32);
      if (!batch || batch.length === 0) break;
      const vectors = await provider.embed(
        batch.map((b) => b.content as string),
        "document",
      );
      await Promise.all(
        batch.map((b, i) => db.from("chunks").update({ embedding: toPgVector(vectors[i]) }).eq("id", b.id)),
      );
    }
  }

  await setDoc(docId, { status: "ready" });
  await enqueueCourseGeneration(`document ready: ${doc.title}`);
  return { done: true, message: "Ready" };
}
