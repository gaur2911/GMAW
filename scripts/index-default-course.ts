/**
 * Makes the hand-written DEFAULT GMAW COURSE searchable, so the AI tutor answers from the same lessons
 * the students read.
 *
 *   npm run course:index                  saves the lessons as search chunks (and builds vectors if embeddings are on)
 *   npm run course:index -- --dry-run     only prints what would be saved
 *
 * It needs no AI key. It stores one built-in document ("GMAW course lessons") marked as a core document,
 * so the teacher cannot delete it and uploads never change it. Quiz questions, answers and the pre/post
 * tests are NOT included, so the tutor cannot read test answers out of its own sources.
 * Safe to run again: it replaces that document's chunks with the current course text.
 */
import "./_env";
import { DEFAULT_MODULES } from "../src/lib/course/default";
import { courseToChunks } from "../src/lib/course/default/chunks";

const dryRun = process.argv.includes("--dry-run");
const FILENAME = "default-course-lessons.md"; // marker only; there is no stored file
const TITLE = "GMAW course lessons (built in)";

async function main() {
  const chunks = courseToChunks(DEFAULT_MODULES);
  const tokens = chunks.reduce((n, c) => n + c.tokenEstimate, 0);
  const biggest = Math.max(...chunks.map((c) => c.tokenEstimate));
  console.log(`Course text: ${chunks.length} chunks, about ${tokens} tokens in total, largest ${biggest} tokens.`);
  if (dryRun) {
    console.log("Dry run: nothing was saved.");
    return;
  }

  const { admin } = await import("../src/lib/supabase/admin");
  const { getEmbeddingProvider, toPgVector } = await import("../src/lib/embeddings");
  const db = admin();

  const { data: found } = await db.from("documents").select("id").eq("original_filename", FILENAME).maybeSingle();
  let docId = found?.id as string | undefined;
  const fields = {
    title: TITLE,
    original_filename: FILENAME,
    file_path: "built-in/default-course-lessons",
    mime_type: "text/markdown",
    size_bytes: chunks.reduce((n, c) => n + c.content.length, 0),
    status: "embedding",
    status_detail: "Built-in course text. Not an uploaded file.",
    tags: ["GMAW theory", "machine", "safety"],
    scope_notes: "The default GMAW course lessons, written by hand from the reference documents. Quizzes and tests are not included.",
    visibility: "students",
    redact_credentials: true,
    is_core: true,
    chunk_count: chunks.length,
    page_count: null,
    updated_at: new Date().toISOString(),
  };
  if (docId) {
    const { error } = await db.from("documents").update(fields).eq("id", docId);
    if (error) throw new Error(`Could not update the document: ${error.message}`);
    await db.from("chunks").delete().eq("document_id", docId);
  } else {
    const { data, error } = await db.from("documents").insert(fields).select("id").single();
    if (error || !data) throw new Error(`Could not create the document: ${error?.message}`);
    docId = data.id as string;
  }

  const rows = chunks.map((c) => ({
    document_id: docId,
    chunk_index: c.index,
    content: c.content,
    section_title: c.sectionTitle,
    page: null,
    token_estimate: c.tokenEstimate,
    admin_only: c.adminOnly,
  }));
  for (let i = 0; i < rows.length; i += 100) {
    const { error } = await db.from("chunks").insert(rows.slice(i, i + 100));
    if (error) throw new Error(`Saving chunks failed: ${error.message}`);
  }
  console.log(`Saved ${rows.length} chunks.`);

  const provider = getEmbeddingProvider();
  if (provider) {
    for (;;) {
      const { data: batch } = await db.from("chunks").select("id, content").eq("document_id", docId).is("embedding", null).order("chunk_index").limit(32);
      if (!batch || batch.length === 0) break;
      const vectors = await provider.embed(batch.map((b) => b.content as string), "document");
      await Promise.all(batch.map((b, i) => db.from("chunks").update({ embedding: toPgVector(vectors[i]) }).eq("id", b.id)));
      console.log(`  vectors added for ${batch.length} chunks`);
    }
  } else {
    console.log("Embeddings are off: search will use keywords only.");
  }

  await db.from("documents").update({ status: "ready", updated_at: new Date().toISOString() }).eq("id", docId);
  console.log("Done. The tutor can now answer from the default course lessons.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
