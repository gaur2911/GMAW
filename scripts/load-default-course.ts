/**
 * Loads the hand-written DEFAULT GMAW COURSE (src/lib/course/default) into the database.
 *
 *   npm run course:load       loads it, then makes it the live course
 *   npm run course:load -- --dry-run     only checks the content and prints what would be loaded
 *
 * It needs no AI key. The course was written from the four reference documents; it is stored exactly like
 * an AI-generated course (modules, units, lessons, quizzes, exercises, the four-tier items and the pre/post
 * test bank), so every screen works the same way.
 *
 * Safe rules:
 *   - If a real course is already live it stops, so it never replaces your course by accident.
 *     (A demo course made by `npm run seed -- --sample-course` is replaced automatically.)
 *   - If an earlier run stopped halfway, the unfinished copy is removed and the load starts again.
 *   - Documents uploaded later add lessons AFTER this course and never change it.
 */
import "./_env";
import { buildCourseRows } from "../src/lib/course/default/build";
import { isReferenceFilename } from "../src/lib/course/default/core";

const dryRun = process.argv.includes("--dry-run");
const force = process.argv.includes("--force");

async function main() {
  const rows = buildCourseRows();
  const units = rows.modules.flatMap((m) => m.units);
  const questionCount = units.reduce((n, u) => n + u.quiz.length, 0);
  console.log(`Default course: ${rows.modules.length} modules, ${units.length} units, ${questionCount} quiz questions,`);
  console.log(`${rows.fourTier.length} four-tier items, ${rows.testBank.length} pre/post test items.`);
  for (const m of rows.modules) console.log(`  ${m.position}. ${m.title}\n     ${m.units.map((u) => u.title).join("  |  ")}`);
  if (dryRun) {
    console.log("\nDry run: nothing was written.");
    return;
  }

  const { need } = await import("./_env");
  need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY");
  const { admin } = await import("../src/lib/supabase/admin");
  const db = admin();

  // Do not replace a real course by accident.
  const { data: active } = await db.from("course_versions").select("id, version, model").eq("is_active", true).maybeSingle();
  if (active && active.model !== "sample" && active.model !== "hand-written" && !force) {
    console.log(`\nA course (version ${active.version}) is already live. Nothing was changed. Use --force only if you really want to replace it.`);
    return;
  }
  if (active && active.model === "hand-written" && !force) {
    console.log(`\nThe default course is already live (version ${active.version}). Nothing was changed.`);
    return;
  }

  // Remove an unfinished earlier load.
  await db.from("course_versions").delete().eq("status", "generating").eq("model", "hand-written");

  const { data: ver } = await db.rpc("next_course_version");
  const { data: version, error: vErr } = await db
    .from("course_versions")
    .insert({
      version: ver as number,
      status: "generating",
      is_active: false,
      model: "hand-written",
      kb_snapshot: { source: "Written by hand from the reference documents (machine manual, SOP, troubleshooting sheet, GMAW procedure guide)." },
      notes: "Default GMAW course, written by hand from the reference documents. Have a welding instructor read it before students use it.",
    })
    .select("id")
    .single();
  if (vErr) throw new Error(vErr.message);
  const versionId = version.id as string;

  try {
    for (const m of rows.modules) {
      const { data: mod, error: mErr } = await db
        .from("modules")
        .insert({ course_version_id: versionId, slug: m.slug, position: m.position, title: m.title, summary: m.summary, objectives: m.objectives, interactive_ids: m.interactive_ids, origin: "base", status: "live" })
        .select("id")
        .single();
      if (mErr) throw new Error(`Module "${m.title}": ${mErr.message}`);

      for (const u of m.units) {
        const { data: unit, error: uErr } = await db
          .from("units")
          .insert({ module_id: mod.id, course_version_id: versionId, slug: u.slug, position: u.position, title: u.title, summary: u.summary, objectives: u.objectives, kb_queries: u.kb_queries })
          .select("id")
          .single();
        if (uErr) throw new Error(`Unit "${u.title}": ${uErr.message}`);

        const { error: tErr } = await db.from("theory_items").insert(u.theory.map((t, i) => ({ unit_id: unit.id, position: i + 1, kind: t.kind, heading: t.heading, body_md: t.body_md, diagram_ids: t.diagram_ids, data: t.data, grounded: true })));
        if (tErr) throw new Error(`Lesson of "${u.title}": ${tErr.message}`);

        const { data: quiz, error: qzErr } = await db.from("quizzes").insert({ unit_id: unit.id, title: `${u.title} quiz` }).select("id").single();
        if (qzErr) throw new Error(qzErr.message);
        const { error: qErr } = await db.from("quiz_questions").insert(u.quiz.map((q, i) => ({ ...q, course_version_id: versionId, quiz_id: quiz.id, unit_id: unit.id, pool: "unit", position: i + 1 })));
        if (qErr) throw new Error(`Quiz of "${u.title}": ${qErr.message}`);

        const { error: eErr } = await db.from("exercises").insert({ unit_id: unit.id, ...u.exercise });
        if (eErr) throw new Error(`Exercise of "${u.title}": ${eErr.message}`);
      }
      console.log(`Saved module ${m.position}: ${m.title}`);
    }

    const { error: fErr } = await db.from("quiz_questions").insert(rows.fourTier.map((f) => ({ ...f, course_version_id: versionId })));
    if (fErr) throw new Error(`Four-tier items: ${fErr.message}`);
    const { error: bErr } = await db.from("quiz_questions").insert(rows.testBank.map((t) => ({ ...t, course_version_id: versionId })));
    if (bErr) throw new Error(`Test bank: ${bErr.message}`);
  } catch (e) {
    // Leave nothing half-loaded behind.
    await db.from("course_versions").delete().eq("id", versionId);
    throw e;
  }

  // Publish: the new version becomes the one students see.
  await db.from("course_versions").update({ is_active: false, status: "superseded" }).eq("is_active", true);
  const { error: pErr } = await db.from("course_versions").update({ status: "ready", is_active: true, finished_at: new Date().toISOString() }).eq("id", versionId);
  if (pErr) throw new Error(pErr.message);

  // The reference documents, if already uploaded, belong to the default course.
  const { data: docs } = await db.from("documents").select("id, original_filename");
  const coreIds = (docs ?? []).filter((d) => isReferenceFilename(d.original_filename as string)).map((d) => d.id as string);
  if (coreIds.length > 0) await db.from("documents").update({ is_core: true }).in("id", coreIds);

  console.log(`\nDone. The default course is live as version ${ver}.`);
  console.log("Documents your teacher uploads from now on add lessons after it and never change it.");
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
