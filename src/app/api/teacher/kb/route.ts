import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";

/** Everything the Knowledge Base page needs in one call: documents, totals, running jobs, course status. */
export async function GET() {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const db = admin();

  const [{ data: documents }, { data: jobs }, { data: versions }] = await Promise.all([
    db.from("documents").select("id, title, original_filename, status, status_detail, tags, scope_notes, visibility, redact_credentials, redaction_count, page_count, chunk_count, size_bytes, uploaded_at, updated_at, is_core, addon_status, addon_note").order("uploaded_at", { ascending: false }),
    db.from("jobs").select("id, type, status, progress, message, error, document_id, created_at, finished_at").in("status", ["queued", "running", "failed"]).order("created_at", { ascending: false }).limit(30),
    db.from("course_versions").select("id, version, status, is_active, notes, created_at, finished_at").order("version", { ascending: false }).limit(5),
  ]);

  const docs = documents ?? [];
  const totals = {
    documents: docs.length,
    chunks: docs.reduce((s, d) => s + (d.chunk_count as number), 0),
    lastUpdated: docs.reduce<string | null>((m, d) => (!m || (d.updated_at as string) > m ? (d.updated_at as string) : m), null),
  };

  const generation = (jobs ?? []).find((j) => j.type === "generate_course" && (j.status === "queued" || j.status === "running"));
  return NextResponse.json({
    documents: docs,
    totals,
    jobs: jobs ?? [],
    course: {
      active: (versions ?? []).find((v) => v.is_active) ?? null,
      latest: versions?.[0] ?? null,
      generating: generation ? { progress: generation.progress, message: generation.message, status: generation.status } : null,
    },
  });
}
