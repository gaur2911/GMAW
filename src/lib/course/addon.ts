import { admin } from "@/lib/supabase/admin";
import { llmJson, asData } from "@/lib/llm";
import { retrieveMany, type Passage } from "@/lib/retrieve";
import type { Job, JobCtx, JobResult } from "@/lib/jobs";
import { clearCourseCache } from "@/lib/progress";
import { cleanInteractiveIds, interactiveCatalogForPrompt } from "@/lib/diagrams/catalog";
import { OutlineSchema } from "@/lib/course/schemas";
import { slugify } from "@/lib/course/normalize";
import { RULES, MODEL, MIN_TIME_FOR_STEP_MS, UNIT_STEPS, UnitUnsupportedError, stepLesson, stepQuiz, stepExercise, stepVerifyUnit, type UnitRef } from "@/lib/course/generate";

/**
 * ADD-ON LESSONS. When the teacher uploads a document after the default course exists, this file writes
 * one extra module from that document alone and appends it to the SAME course version. Nothing in the
 * default course is touched: its modules, units, quizzes, the pre/post test bank and every student's
 * progress stay exactly as they were.
 *
 *   - Written only from the new document (search is limited to it), then fact-checked like any other lesson.
 *   - Hidden from students (status "building") until it is finished and verified, then "live".
 *   - If the document is removed or hidden, the module is "archived", never deleted, so students'
 *     progress, quiz answers and uploaded results on it stay in the research data.
 *   - No pre/post test items are added, so the study's tests stay the same for everyone.
 */

interface AddonState {
  // null (not undefined) when cleared: the job runner merges saved state, and a missing key would bring back the old value.
  docId?: string | null;
  moduleId?: string | null;
  units?: UnitRef[] | null;
  done?: string[];
  dropped?: string[];
}

type Doc = { id: string; title: string; chunk_count: number };

/** How many units an uploaded document is worth, from its size (in passages). */
export function unitsForSize(chunkCount: number): number {
  if (chunkCount < 12) return 1;
  if (chunkCount < 40) return 2;
  return 3;
}

export async function generateAddons(job: Job, ctx: JobCtx, version: { id: string; version: number }): Promise<JobResult> {
  const db = admin();
  const state: AddonState = { ...(job.state as AddonState) };
  const done = new Set(state.done ?? []);
  const dropped = new Set(state.dropped ?? []);

  const persist = async (message: string): Promise<JobResult> => {
    const total = 1 + (state.units?.length ?? 2) * UNIT_STEPS.length;
    const progress = Math.min(95, Math.round((done.size / total) * 100));
    state.done = [...done];
    state.dropped = [...dropped];
    await db.from("jobs").update({ state: { ...state }, progress, message }).eq("id", job.id);
    return { done: false, progress, message, state: { ...state } };
  };

  for (;;) {
    // ---- Pick the next uploaded document that has no add-on module yet ----
    if (!state.docId) {
      const doc = await nextDocument();
      if (!doc) return { done: true, progress: 100, message: "Default course is intact. Add-on lessons are up to date.", state: {} };
      if (ctx.timeLeft() < MIN_TIME_FOR_STEP_MS) return persist("Waiting for the next add-on document");

      await db.from("documents").update({ addon_status: "generating", addon_note: null }).eq("id", doc.id);
      // A half-built module from a run that was interrupted is removed first (students never saw it).
      await db.from("modules").delete().eq("source_document_id", doc.id).eq("status", "building");

      const made = await buildAddonOutline(doc, version.id);
      if (!made) {
        await db.from("documents").update({ addon_status: "skipped", addon_note: "No GMAW lesson material was found in this document, so no lessons were added." }).eq("id", doc.id);
        continue;
      }
      state.docId = doc.id;
      state.moduleId = made.moduleId;
      state.units = made.units;
      done.clear();
      dropped.clear();
      done.add("outline");
      await persist(`Add-on lessons from "${doc.title}": outline created`);
    }

    const docId = state.docId!;
    const units = state.units ?? [];

    // ---- Write each unit, only from this document ----
    const cache = new Map<string, Passage[]>();
    const passagesFor = async (u: UnitRef) => {
      if (!cache.has(u.id)) cache.set(u.id, await retrieveMany(u.queries.length ? u.queries : [u.title], 6, 14, [docId]));
      return cache.get(u.id)!;
    };

    for (const u of units) {
      if (dropped.has(u.id)) continue;
      for (const s of UNIT_STEPS) {
        const key = `${u.id}:${s}`;
        if (done.has(key)) continue;
        if (ctx.timeLeft() < MIN_TIME_FOR_STEP_MS) return persist(`Writing add-on lessons (${done.size} steps done)`);
        const passages = await passagesFor(u);
        try {
          if (s === "lesson") await stepLesson(u, passages);
          if (s === "quiz") await stepQuiz(u, passages, version.id);
          if (s === "exercise") await stepExercise(u, passages);
          if (s === "verify") await stepVerifyUnit(u, passages);
        } catch (e) {
          // A unit the document cannot support is dropped; the rest of the module carries on.
          if (e instanceof UnitUnsupportedError) {
            dropped.add(u.id);
            break;
          }
          throw e;
        }
        done.add(key);
        await persist(`Add-on unit "${u.title}": ${s} done`);
      }
    }

    // ---- Finish: remove dropped units and units with no exercise, then open the module to students ----
    for (const id of dropped) await db.from("units").delete().eq("id", id);
    const kept: string[] = [];
    for (const u of units) {
      if (dropped.has(u.id)) continue;
      const [{ count: lessons }, { count: ex }] = await Promise.all([
        db.from("theory_items").select("id", { count: "exact", head: true }).eq("unit_id", u.id).eq("grounded", true),
        db.from("exercises").select("id", { count: "exact", head: true }).eq("unit_id", u.id).eq("grounded", true),
      ]);
      if ((lessons ?? 0) > 0 && (ex ?? 0) > 0) kept.push(u.id);
      else await db.from("units").delete().eq("id", u.id);
    }

    if (kept.length === 0) {
      await db.from("modules").delete().eq("id", state.moduleId!);
      await db.from("documents").update({ addon_status: "skipped", addon_note: "The material could not be turned into lessons that pass the fact check, so none were added." }).eq("id", docId);
    } else {
      await db.from("modules").update({ status: "live" }).eq("id", state.moduleId!);
      await db.from("documents").update({ addon_status: "ready", addon_note: null }).eq("id", docId);
      clearCourseCache();
    }

    state.docId = null;
    state.moduleId = null;
    state.units = null;
    done.clear();
    dropped.clear();
    await persist("Add-on lessons saved");
  }
}

/** The oldest visible, ready, non-core document that has not had add-on lessons made yet. */
async function nextDocument(): Promise<Doc | null> {
  const { data } = await admin()
    .from("documents")
    .select("id, title, chunk_count, addon_status")
    .eq("status", "ready")
    .eq("visibility", "students")
    .eq("is_core", false)
    .gt("chunk_count", 0)
    .or("addon_status.is.null,addon_status.eq.generating")
    .order("uploaded_at", { ascending: true })
    .limit(1);
  const d = data?.[0];
  return d ? { id: d.id as string, title: d.title as string, chunk_count: d.chunk_count as number } : null;
}

async function buildAddonOutline(doc: Doc, versionId: string): Promise<{ moduleId: string; units: UnitRef[] } | null> {
  const db = admin();

  const { data: chunks } = await db
    .from("chunks")
    .select("content, section_title, chunk_index")
    .eq("document_id", doc.id)
    .eq("admin_only", false)
    .order("chunk_index")
    .limit(600);
  const rows = chunks ?? [];
  if (rows.length === 0) return null;
  const titles = [...new Set(rows.map((r) => r.section_title as string | null).filter((t): t is string => !!t))].slice(0, 100);
  // About twelve passages spread evenly through the document show the model what it really says.
  const step = Math.max(1, Math.floor(rows.length / 12));
  const sample = rows.filter((_, i) => i % step === 0).slice(0, 12).map((r, i) => `[P${i + 1}] ${r.section_title ? `(${r.section_title}) ` : ""}${(r.content as string).slice(0, 1200)}`);

  // What the default course already teaches, so the add-on adds something new instead of repeating it.
  const { data: base } = await db
    .from("units")
    .select("title, modules!inner(origin, course_version_id)")
    .eq("course_version_id", versionId)
    .eq("modules.origin", "base");
  const baseTitles = ((base ?? []) as { title: string }[]).map((b) => b.title);

  const maxUnits = unitsForSize(doc.chunk_count);
  const outline = await llmJson(
    {
      purpose: "addon_outline",
      model: MODEL(),
      effort: "medium",
      maxTokens: 6000,
      system: RULES,
      user: `A teacher has added a new document to a course that already exists. Plan ONE extra module from this document only.

Rules for this module:
- Use only what this document's passages say about the GMAW (MIG/MAG) process, the welding simulator, or safe practice. If the document has no such material, return an empty list of modules.
- The default course already teaches these units. Do not repeat them. Focus on what is new, deeper or different in this document:
${baseTitles.map((t) => `  - ${t}`).join("\n") || "  (none yet)"}
- Give the module ${maxUnits === 1 ? "exactly 1 unit" : `1 to ${maxUnits} units`}. Each unit must be teachable from the passages and end in a hands-on exercise on the AT Weldsim.
- For every unit give 2 to 4 plain-language search queries that would find its material in this document.
- Choose 1 or 2 interactive diagram ids (interactive_ids) for the module from this list:
${interactiveCatalogForPrompt()}

Table of contents of the document:
${asData("table of contents", titles.join("; ").slice(0, 6000) || "(no headings)")}

Sample passages:
${asData("reference passages", sample.join("\n\n"))}`,
    },
    OutlineSchema,
  );

  const m = outline.modules.find((x) => x.units.length > 0);
  if (!m) return null;

  const short = doc.id.replace(/-/g, "").slice(0, 6);
  const { data: existing } = await db.from("units").select("slug").eq("course_version_id", versionId);
  const usedSlugs = new Set((existing ?? []).map((e) => e.slug as string));
  const { data: lastMod } = await db.from("modules").select("position").eq("course_version_id", versionId).order("position", { ascending: false }).limit(1);
  const position = ((lastMod?.[0]?.position as number | undefined) ?? 0) + 1;

  const { data: mod, error: mErr } = await db
    .from("modules")
    .insert({
      course_version_id: versionId,
      slug: `${slugify(m.slug || m.title)}-${short}`,
      position,
      title: m.title,
      summary: m.summary,
      objectives: m.objectives,
      interactive_ids: cleanInteractiveIds(m.interactive_ids, m.title),
      origin: "addon",
      status: "building",
      source_document_id: doc.id,
    })
    .select("id")
    .single();
  if (mErr) throw new Error(mErr.message);

  const refs: UnitRef[] = [];
  for (const u of m.units.slice(0, maxUnits)) {
    let slug = `${slugify(u.slug || u.title)}-${short}`;
    while (usedSlugs.has(slug)) slug += "-x";
    usedSlugs.add(slug);
    const { data: row, error: uErr } = await db
      .from("units")
      .insert({ module_id: mod.id, course_version_id: versionId, slug, position: refs.length + 1, title: u.title, summary: u.summary, objectives: u.objectives, kb_queries: u.search_queries })
      .select("id")
      .single();
    if (uErr) throw new Error(uErr.message);
    refs.push({ id: row.id as string, slug, title: u.title, summary: u.summary, objectives: u.objectives, queries: u.search_queries, moduleTitle: m.title });
  }
  return { moduleId: mod.id as string, units: refs };
}

// ---------------------------------------------------------------------------------------------
// Document removed or hidden / shown again
// ---------------------------------------------------------------------------------------------

/** Hides the add-on lessons of a document from students. Nothing is deleted, so student data on them is kept. */
export async function archiveAddonsForDocument(docId: string) {
  await admin().from("modules").update({ status: "archived" }).eq("source_document_id", docId).eq("origin", "addon").neq("status", "building");
  clearCourseCache();
}

/** Shows the add-on lessons of a document again. Returns false when there were none (they must be written). */
export async function restoreAddonsForDocument(docId: string): Promise<boolean> {
  const { data } = await admin().from("modules").update({ status: "live" }).eq("source_document_id", docId).eq("origin", "addon").eq("status", "archived").select("id");
  clearCourseCache();
  return (data?.length ?? 0) > 0;
}

/** Called when add-on generation fails for good: the half-built module is removed and the document is marked. */
export async function markAddonFailed(message: string) {
  const db = admin();
  const { data: stuck } = await db.from("documents").select("id").eq("addon_status", "generating");
  for (const d of stuck ?? []) {
    await db.from("modules").delete().eq("source_document_id", d.id).eq("status", "building");
    await db.from("documents").update({ addon_status: "failed", addon_note: message.slice(0, 300) }).eq("id", d.id);
  }
}
