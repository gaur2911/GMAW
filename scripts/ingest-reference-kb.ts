/**
 * Builds the DEFAULT COURSE from the files in ./reference-kb.
 *
 *   npm run ingest:reference                  (reads the files, builds the index, then writes the default course)
 *   npm run ingest:reference -- --no-course   (index only; skips the course, which costs API credit)
 *
 * It does exactly what the teacher's upload does (stores the file, creates the document record, runs the
 * ingestion job: text extraction, credential removal, chunking, embeddings), and marks each file as a
 * CORE document. Core documents make up the default GMAW course. That course is built once and is never
 * regenerated or removed by anything the teacher uploads later; uploaded documents only add lessons after it.
 * Running this again is safe: files already loaded are skipped, and an existing default course is left alone.
 */
import { need } from "./_env";
need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY");
// (The AI key is only needed to WRITE a course. If the default course is already loaded, use --no-course.)
if (!process.argv.includes("--no-course")) need(process.env.LLM_PROVIDER === "groq" ? "GROQ_API_KEY" : "ANTHROPIC_API_KEY"); // TEMPORARY: GROQ

import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { admin } from "../src/lib/supabase/admin";
import { enqueueJob, runWorkerTick } from "../src/lib/jobs";
import { SUPPORTED_EXTENSIONS, extensionOf } from "../src/lib/ingest/extract";

const skipCourse = process.argv.includes("--no-course");

async function main() {
  const db = admin();
  const dir = path.join(process.cwd(), "reference-kb");
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => (SUPPORTED_EXTENSIONS as readonly string[]).includes(extensionOf(f))) : [];
  if (files.length === 0) {
    console.error("No files found in ./reference-kb.");
    process.exit(1);
  }
  if (!skipCourse) console.log("Note: this will also generate the whole course with the AI model, which uses API credit. Use --no-course to skip that.\n");

  const { data: existing } = await db.from("documents").select("original_filename");
  const have = new Set((existing ?? []).map((d) => d.original_filename as string));

  for (const name of files) {
    if (have.has(name)) {
      await db.from("documents").update({ is_core: true }).eq("original_filename", name);
      console.log(`Skipping ${name} (already in the knowledge base; marked as part of the default course).`);
      continue;
    }
    const buf = fs.readFileSync(path.join(dir, name));
    const storagePath = `${randomUUID()}/${name.replace(/[^A-Za-z0-9._-]+/g, "_")}`;
    const { error: upErr } = await db.storage.from("kb-documents").upload(storagePath, buf, { contentType: "application/octet-stream" });
    if (upErr) {
      console.error(`Upload of ${name} failed: ${upErr.message}`);
      continue;
    }
    const { data: doc, error } = await db
      .from("documents")
      .insert({ title: name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "), original_filename: name, file_path: storagePath, size_bytes: buf.length, is_core: true })
      .select("id")
      .single();
    if (error) {
      console.error(`Could not register ${name}: ${error.message}`);
      continue;
    }
    await enqueueJob("ingest_document", {}, doc.id as string);
    console.log(`Queued ${name} (${(buf.length / 1048576).toFixed(1)} MB)`);
  }

  // Run jobs until the queue is quiet.
  for (let i = 0; i < 200; i++) {
    await runWorkerTick(120_000);
    const { data: open } = await db.from("jobs").select("type, status, message, progress").in("status", ["queued", "running"]);
    const relevant = (open ?? []).filter((j) => !skipCourse || j.type !== "generate_course");
    if (skipCourse) await db.from("jobs").update({ status: "done", message: "Skipped (--no-course)" }).eq("type", "generate_course").eq("status", "queued");
    if (relevant.length === 0) break;
    console.log(relevant.map((j) => `${j.type}: ${j.progress}% ${j.message ?? ""}`).join("\n"));
    await new Promise((r) => setTimeout(r, 3000));
  }

  const { data: docs } = await db.from("documents").select("title, status, chunk_count, redaction_count, status_detail").order("title");
  console.log("\nKnowledge base:");
  for (const d of docs ?? []) console.log(`  ${String(d.status).padEnd(8)} ${String(d.chunk_count).padStart(4)} passages  ${String(d.redaction_count).padStart(2)} secrets removed  ${d.title}${d.status_detail ? `  (${d.status_detail})` : ""}`);
  const { data: active } = await db.from("course_versions").select("id, version").eq("is_active", true).maybeSingle();
  if (active) {
    const { data: mods } = await db.from("modules").select("id, title, position, origin, units(title)").eq("course_version_id", active.id).order("position");
    console.log(`\nDefault course (version ${active.version}):`);
    for (const m of mods ?? []) console.log(`  ${m.position}. ${m.title}  [${m.origin}]  ${(m.units as { title: string }[]).length} units`);
  } else if (!skipCourse) {
    console.log("\nThe default course is not live yet. Run this command again to continue; it picks up where it stopped.");
  }

  const { data: leaked } = await db.from("chunks").select("id").ilike("content", "%password (1111)%").limit(1);
  console.log(leaked && leaked.length ? "\nWARNING: the administrator password is present in a chunk!" : "\nCheck passed: the administrator password text is not present in any stored chunk.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
