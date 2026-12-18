import { admin } from "@/lib/supabase/admin";
import { cleanInteractiveIds } from "@/lib/diagrams/catalog";
import { getSettings } from "@/lib/settings";

/**
 * Reads the active (AI-generated) course together with one student's progress.
 *
 * Progress is stored against the unit it was earned in. When the course is regenerated, a unit
 * in the new version that has the same slug picks up the student's earlier progress, so
 * nothing already earned is lost.
 */

export type UnitStatus = "locked" | "available" | "in_progress" | "done";

export interface UnitView {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  objectives: string[];
  position: number;
  moduleId: string;
  moduleTitle: string;
  modulePosition: number;
  /** True for lessons added from a document the teacher uploaded after the default course. */
  isAddon: boolean;
  status: UnitStatus;
  theory_done: boolean;
  best_quiz_score: number | null;
  quiz_mastered: boolean;
  checklist_done: boolean;
  exercise_done: boolean;
  started: boolean;
}

export interface ModuleView {
  id: string;
  title: string;
  summary: string | null;
  position: number;
  interactiveIds: string[];
  origin: "base" | "addon";
  units: UnitView[];
}

export interface CourseView {
  versionId: string;
  version: number;
  modules: ModuleView[];
  /** The default course only, in learning order. Progress totals, the post-test and badges use this. */
  units: UnitView[];
  /** Every unit students can open: the default course plus any add-on lessons. Use it to find a unit by id. */
  allUnits: UnitView[];
}

export interface TestState {
  done: boolean;
  unlocked: boolean;
  lastAttemptId: string | null;
  scorePercent: number | null;
  finishedAt: string | null;
  lockedReason?: string;
}

interface ProgressRow {
  unit_id: string;
  unit_slug: string;
  theory_done: boolean;
  best_quiz_score: number | null;
  quiz_mastered: boolean;
  checklist_done: boolean;
  exercise_done: boolean;
}

export async function getActiveVersion(): Promise<{ id: string; version: number } | null> {
  const { data } = await admin().from("course_versions").select("id, version").eq("is_active", true).maybeSingle();
  return data ? { id: data.id as string, version: data.version as number } : null;
}

/**
 * The course structure (version, modules, units) is the same for every student and changes only when a
 * new course is published, so it is kept in memory for 45 seconds instead of being read on every page.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Row = Record<string, any>;
type Structure = { active: { id: string; version: number }; modules: Row[]; units: Row[] };
let structureCache: { at: number; value: Structure | null } | null = null;

export function clearCourseCache() {
  structureCache = null;
}

async function loadStructure(): Promise<Structure | null> {
  if (structureCache && Date.now() - structureCache.at < 45_000) return structureCache.value;
  const db = admin();
  const active = await getActiveVersion();
  let value: Structure | null = null;
  if (active) {
    const [m, u] = await Promise.all([
      db.from("modules").select("*").eq("course_version_id", active.id).eq("status", "live").order("position"),
      db.from("units").select("*").eq("course_version_id", active.id).order("position"),
    ]);
    // Units of modules that are not live (building or archived add-on lessons) are left out.
    const liveModules = new Set((m.data ?? []).map((x) => x.id as string));
    value = { active, modules: m.data ?? [], units: (u.data ?? []).filter((x) => liveModules.has(x.module_id as string)) };
  }
  structureCache = { at: Date.now(), value };
  return value;
}

/**
 * Whether a unit is open (before its own mastery is considered).
 * The default course is one chain: a unit opens when the previous unit's quiz is mastered.
 * An add-on module is its own optional chain: its first unit opens after the pre-test, then one by one.
 */
export function isUnitUnlocked(input: { isAddon: boolean; moduleId: string; prev: { moduleId: string; quiz_mastered: boolean } | null; pretestDone: boolean }): boolean {
  const { isAddon, moduleId, prev, pretestDone } = input;
  const prevMastered = isAddon ? (prev && prev.moduleId === moduleId ? prev.quiz_mastered : true) : prev ? prev.quiz_mastered : true;
  return pretestDone && prevMastered;
}

export async function getCourse(studentId: string | null): Promise<CourseView | null> {
  const db = admin();
  // The student's own rows do not depend on the course version, so they are fetched at the same time.
  const studentQueries = studentId
    ? Promise.all([
        db.from("student_progress").select("*").eq("student_id", studentId),
        db.from("quiz_attempts").select("id", { count: "exact", head: true }).eq("student_id", studentId).eq("kind", "pre").eq("status", "finished"),
      ])
    : null;
  const structure = await loadStructure();
  if (!structure) {
    await studentQueries?.catch(() => undefined);
    return null;
  }
  const { active, modules, units } = structure;

  // Merge progress by slug across versions.
  const bySlug = new Map<string, { theory_done: boolean; best: number | null; mastered: boolean; checklist: boolean; exercise: boolean; started: boolean }>();
  let pretestDone = true;
  if (studentQueries) {
    const [{ data: rows }, { count: pre }] = await studentQueries;
    pretestDone = (pre ?? 0) > 0;
    for (const r of (rows ?? []) as ProgressRow[]) {
      const cur = bySlug.get(r.unit_slug) ?? { theory_done: false, best: null, mastered: false, checklist: false, exercise: false, started: true };
      bySlug.set(r.unit_slug, {
        theory_done: cur.theory_done || r.theory_done,
        best: r.best_quiz_score == null ? cur.best : Math.max(cur.best ?? 0, Number(r.best_quiz_score)),
        mastered: cur.mastered || r.quiz_mastered,
        checklist: cur.checklist || r.checklist_done,
        exercise: cur.exercise || r.exercise_done,
        started: true,
      });
    }
  }

  const modById = new Map((modules ?? []).map((m) => [m.id as string, m]));
  const flat: UnitView[] = [];
  const ordered = [...(units ?? [])].sort((a, b) => {
    const ma = modById.get(a.module_id as string)?.position ?? 0;
    const mb = modById.get(b.module_id as string)?.position ?? 0;
    return ma - mb || (a.position as number) - (b.position as number);
  });

  ordered.forEach((u, i) => {
    const m = modById.get(u.module_id as string)!;
    const p = bySlug.get(u.slug as string);
    // The default course is one chain. Each add-on module is its own optional chain: its first unit opens
    // after the pre-test, and the next ones open as the student masters the one before.
    const isAddon = m.origin === "addon";
    const unlocked = isUnitUnlocked({ isAddon, moduleId: m.id as string, prev: i === 0 ? null : flat[i - 1], pretestDone });
    const mastered = p?.mastered ?? false;
    const exerciseDone = p?.exercise ?? false;
    let status: UnitStatus = "locked";
    if (unlocked || mastered) {
      status = mastered && exerciseDone ? "done" : p?.started ? "in_progress" : "available";
    }
    flat.push({
      id: u.id as string,
      slug: u.slug as string,
      title: u.title as string,
      summary: (u.summary as string) ?? null,
      objectives: (u.objectives as string[]) ?? [],
      position: u.position as number,
      moduleId: m.id as string,
      moduleTitle: m.title as string,
      modulePosition: m.position as number,
      isAddon,
      status,
      theory_done: p?.theory_done ?? false,
      best_quiz_score: p?.best ?? null,
      quiz_mastered: mastered,
      checklist_done: p?.checklist ?? false,
      exercise_done: exerciseDone,
      started: p?.started ?? false,
    });
  });

  const view: CourseView = {
    versionId: active.id,
    version: active.version,
    modules: (modules ?? []).map((m) => ({
      id: m.id as string,
      title: m.title as string,
      summary: (m.summary as string) ?? null,
      position: m.position as number,
      interactiveIds: cleanInteractiveIds((m.interactive_ids as string[]) ?? [], m.title as string),
      origin: m.origin === "addon" ? "addon" : "base",
      units: flat.filter((u) => u.moduleId === m.id),
    })),
    units: flat.filter((u) => !u.isAddon),
    allUnits: flat,
  };
  return view;
}

export interface TestAttemptRow {
  id: string;
  kind: string;
  score_percent: number | null;
  finished_at: string | null;
}

/** The student's finished pre, post and retention attempts (one query). */
export async function loadTestAttempts(studentId: string): Promise<TestAttemptRow[]> {
  const { data } = await admin()
    .from("quiz_attempts")
    .select("id, kind, score_percent, finished_at, status")
    .eq("student_id", studentId)
    .in("kind", ["pre", "post", "retention"])
    .eq("status", "finished")
    .order("finished_at", { ascending: false });
  return (data ?? []) as TestAttemptRow[];
}

/** Works out which tests are open, done or locked. No database access, so callers can fetch the inputs in parallel. */
export function computeTestStates(
  data: TestAttemptRow[],
  course: CourseView | null,
  settings: { retention_quiz_days: number },
): { pre: TestState; post: TestState; retention: TestState } {
  const last = (kind: string) => data.find((a) => a.kind === kind);
  const mk = (kind: string, unlocked: boolean, lockedReason?: string): TestState => {
    const a = last(kind);
    return {
      done: !!a,
      unlocked,
      lastAttemptId: (a?.id as string) ?? null,
      scorePercent: a?.score_percent != null ? Number(a.score_percent) : null,
      finishedAt: (a?.finished_at as string) ?? null,
      lockedReason: unlocked ? undefined : lockedReason,
    };
  };

  const pre = mk("pre", true);
  const allMastered = !!course && course.units.length > 0 && course.units.every((u) => u.quiz_mastered);
  const post = mk("post", pre.done && allMastered, !pre.done ? "Take the pre-test first." : "Finish every unit quiz to unlock the post-test.");
  let retentionUnlocked = false;
  let retentionReason = "Finish the post-test first.";
  if (post.done && post.finishedAt) {
    const unlockAt = new Date(post.finishedAt).getTime() + settings.retention_quiz_days * 86_400_000;
    retentionUnlocked = Date.now() >= unlockAt;
    retentionReason = `Unlocks on ${new Date(unlockAt).toLocaleDateString("en-IN")}.`;
  }
  const retention = mk("retention", retentionUnlocked, retentionReason);
  return { pre, post, retention };
}

/** State of the pre-test, post-test and delayed retention quiz for one student. */
export async function getTestStates(studentId: string, course: CourseView | null): Promise<{ pre: TestState; post: TestState; retention: TestState }> {
  const [data, settings] = await Promise.all([loadTestAttempts(studentId), getSettings()]);
  return computeTestStates(data, course, settings);
}

/** Creates or updates the progress row of one unit (server only). */
export async function updateProgress(
  studentId: string,
  unit: { id: string; slug: string },
  patch: Partial<{
    theory_done: boolean;
    theory_seconds_add: number;
    best_quiz_score: number;
    quiz_mastered: boolean;
    checklist_done: boolean;
    exercise_done: boolean;
  }>,
) {
  const db = admin();
  const { data: row } = await db.from("student_progress").select("*").eq("student_id", studentId).eq("unit_id", unit.id).maybeSingle();
  const next = {
    student_id: studentId,
    unit_id: unit.id,
    unit_slug: unit.slug,
    theory_done: patch.theory_done ?? row?.theory_done ?? false,
    theory_seconds: (row?.theory_seconds ?? 0) + (patch.theory_seconds_add ?? 0),
    best_quiz_score:
      patch.best_quiz_score != null ? Math.max(Number(row?.best_quiz_score ?? 0), patch.best_quiz_score) : (row?.best_quiz_score ?? null),
    quiz_mastered: patch.quiz_mastered ?? row?.quiz_mastered ?? false,
    checklist_done: patch.checklist_done ?? row?.checklist_done ?? false,
    exercise_done: patch.exercise_done ?? row?.exercise_done ?? false,
    updated_at: new Date().toISOString(),
    status: "in_progress" as "in_progress" | "done",
    completed_at: row?.completed_at ?? null,
  };
  if (next.quiz_mastered && next.exercise_done) {
    next.status = "done";
    next.completed_at = next.completed_at ?? new Date().toISOString();
  }
  await db.from("student_progress").upsert(next);
  return next;
}

/** Finds a unit of the ACTIVE course by id (students must not reach units of old versions). */
export async function getUnit(unitId: string) {
  const db = admin();
  const { data } = await db
    .from("units")
    .select("*, course_versions!inner(is_active)")
    .eq("id", unitId)
    .eq("course_versions.is_active", true)
    .maybeSingle();
  return data as { id: string; slug: string; title: string; summary: string | null; objectives: string[]; module_id: string; course_version_id: string } | null;
}
