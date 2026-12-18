import { cache } from "react";
import { admin } from "@/lib/supabase/admin";
import { selectAll } from "@/lib/supabase/paginate";
import { logEvent } from "@/lib/events";
import { getSettings } from "@/lib/settings";
import { getCourse } from "@/lib/progress";
import { flatten, type ResultValues } from "@/lib/results/types";
import { BADGES, BADGE_BY_KEY, POINTS, currentStreak, dayKey, levelFor, type Stats } from "@/lib/gamification/config";

/**
 * Points, levels, badges and streaks (server side). Rules live in config.ts.
 * Points are recorded once per "dedupe key", so retrying a request never double-counts.
 */

export async function awardPoints(
  studentId: string,
  kind: string,
  points: number,
  opts: { dedupeKey?: string; refId?: string } = {},
): Promise<boolean> {
  const { error } = await admin().from("points_events").insert({
    student_id: studentId,
    kind,
    points,
    ref_id: opts.refId ?? null,
    dedupe_key: opts.dedupeKey ?? null,
  });
  if (error) return false; // duplicate dedupe_key or a database problem: nothing awarded
  await logEvent(studentId, "points_award", { kind, points });
  return true;
}

/** A small reward for practising on a new day. Call after any learning action. */
export async function awardDailyPractice(studentId: string) {
  await awardPoints(studentId, "daily_practice", POINTS.dailyPractice, { dedupeKey: `daily:${dayKey()}` });
}

/** Curiosity points for thoughtful tutor questions, capped per day. */
export async function awardCuriosity(studentId: string, bloom: string | null) {
  if (!bloom || !["apply", "analyse", "evaluate", "create"].includes(bloom)) return;
  const day = dayKey();
  for (let i = 1; i <= POINTS.curiosityDailyCap; i++) {
    const ok = await awardPoints(studentId, "curiosity", POINTS.curiosity, { dedupeKey: `curious:${day}:${i}` });
    if (ok) return;
  }
}

export const totalPoints = cache(async (studentId: string): Promise<number> => {
  const { data } = await selectAll(() => admin().from("points_events").select("points").eq("student_id", studentId));
  return (data ?? []).reduce((s, r) => s + (r.points as number), 0);
});

/** Every day on which the student did something that counts as practice. */
async function practiceDays(studentId: string): Promise<string[]> {
  const { data } = await admin()
    .from("events")
    .select("created_at")
    .eq("student_id", studentId)
    .in("type", ["quiz_finish", "test_finish", "submission_upload", "tutor_question", "checklist_done", "theory_time"])
    .order("created_at", { ascending: false })
    .limit(1000);
  return [...new Set((data ?? []).map((e) => dayKey(new Date(e.created_at as string))))];
}

/** Everything the badge rules need, computed from the database. */
export async function computeStats(studentId: string): Promise<Stats> {
  const db = admin();
  const settings = await getSettings();
  const course = await getCourse(studentId);

  const [attempts, checklists, subs, results, tutorQs, deepQs, surveys, days] = await Promise.all([
    db.from("quiz_attempts").select("kind, score_percent").eq("student_id", studentId).eq("status", "finished"),
    db.from("checklist_completions").select("id", { count: "exact", head: true }).eq("student_id", studentId),
    db.from("exercise_submissions").select("id, exercise_id, created_at, status").eq("student_id", studentId).in("status", ["confirmed", "manual"]).order("created_at"),
    db.from("extracted_results").select("submission_id, final_values").eq("student_id", studentId).eq("student_confirmed", true),
    db.from("tutor_messages").select("id", { count: "exact", head: true }).eq("student_id", studentId).eq("role", "student"),
    db.from("tutor_message_meta").select("bloom_level").eq("student_id", studentId).in("bloom_level", ["apply", "analyse", "evaluate", "create"]),
    db.from("survey_responses").select("id", { count: "exact", head: true }).eq("student_id", studentId),
    practiceDays(studentId),
  ]);

  const att = attempts.data ?? [];
  const learning = att.filter((a) => ["unit", "practice", "weakness"].includes(a.kind as string));
  const pre = att.find((a) => a.kind === "pre");
  const post = att.find((a) => a.kind === "post");

  // Improvement per exercise: compare each confirmed attempt with the one before it, and with all earlier ones.
  const totalBySub = new Map<string, number>();
  for (const r of results.data ?? []) {
    const t = flatten(r.final_values as ResultValues).total_score;
    if (t != null) totalBySub.set(r.submission_id as string, t);
  }
  const perExercise = new Map<string, number[]>();
  for (const s of subs.data ?? []) {
    const t = totalBySub.get(s.id as string);
    if (t == null) continue;
    const arr = perExercise.get(s.exercise_id as string) ?? [];
    arr.push(t);
    perExercise.set(s.exercise_id as string, arr);
  }
  let improvements = 0;
  let personalBests = 0;
  let passes = 0;
  for (const arr of perExercise.values()) {
    arr.forEach((t, i) => {
      if (t >= settings.exercise_passing_score) passes++;
      if (i > 0 && t > arr[i - 1]) improvements++;
      if (i > 0 && t > Math.max(...arr.slice(0, i))) personalBests++;
    });
  }

  return {
    total_units: course?.units.length ?? 0,
    units_mastered: course?.units.filter((u) => u.quiz_mastered).length ?? 0,
    units_done: course?.units.filter((u) => u.status === "done").length ?? 0,
    quizzes_finished: learning.length,
    perfect_quizzes: learning.filter((a) => Number(a.score_percent) >= 100).length,
    checklists: checklists.count ?? 0,
    submissions: (subs.data ?? []).length,
    improvements,
    personal_bests: personalBests,
    passes,
    streak_days: currentStreak(days, dayKey()),
    tutor_questions: tutorQs.count ?? 0,
    deep_questions: (deepQs.data ?? []).length,
    pre_done: !!pre,
    post_done: !!post,
    post_improved: !!pre && !!post && Number(post.score_percent) > Number(pre.score_percent),
    surveys: surveys.count ?? 0,
  };
}

/** Awards any badges the student has newly earned. Returns their keys. */
export async function evaluateBadges(studentId: string): Promise<string[]> {
  const db = admin();
  const [stats, { data: have }] = await Promise.all([computeStats(studentId), db.from("badges").select("badge_key").eq("student_id", studentId)]);
  const owned = new Set((have ?? []).map((b) => b.badge_key as string));
  const fresh = BADGES.filter((b) => !owned.has(b.key) && b.earned(stats));
  for (const b of fresh) {
    const { error } = await db.from("badges").insert({ student_id: studentId, badge_key: b.key });
    if (!error) await logEvent(studentId, "badge_award", { badge: b.key });
  }
  return fresh.map((b) => b.key);
}

export interface GameState {
  points: number;
  level: number;
  levelName: string;
  nextLevelName: string | null;
  nextLevelAt: number | null;
  levelProgressPercent: number;
  streak: number;
  badges: { key: string; name: string; description: string; category: string; awarded_at: string }[];
}

export async function getGameState(studentId: string): Promise<GameState> {
  const db = admin();
  const [points, { data: badgeRows }, days] = await Promise.all([
    totalPoints(studentId),
    db.from("badges").select("badge_key, awarded_at").eq("student_id", studentId).order("awarded_at", { ascending: false }),
    practiceDays(studentId),
  ]);
  const lvl = levelFor(points);
  return {
    points,
    level: lvl.current.level,
    levelName: lvl.current.name,
    nextLevelName: lvl.next?.name ?? null,
    nextLevelAt: lvl.next?.minPoints ?? null,
    levelProgressPercent: lvl.progressPercent,
    streak: currentStreak(days, dayKey()),
    badges: (badgeRows ?? [])
      .map((b) => {
        const def = BADGE_BY_KEY.get(b.badge_key as string);
        return def ? { key: def.key, name: def.name, description: def.description, category: def.category, awarded_at: b.awarded_at as string } : null;
      })
      .filter((b): b is NonNullable<typeof b> => b !== null),
  };
}

/** Class progress bar for the optional leaderboard: average share of units mastered, with no names. */
export async function classProgress(): Promise<{ percent: number; students: number }> {
  const db = admin();
  const course = await getCourse(null);
  const total = course?.units.length ?? 0;
  const { data: students } = await db.from("students").select("id");
  if (!total || !students?.length) return { percent: 0, students: students?.length ?? 0 };
  const { data: prog } = await selectAll(() => db.from("student_progress").select("student_id, unit_slug, quiz_mastered").eq("quiz_mastered", true));
  const slugs = new Set((course?.units ?? []).map((u) => u.slug));
  const mastered = new Set((prog ?? []).filter((p) => slugs.has(p.unit_slug as string)).map((p) => `${p.student_id}:${p.unit_slug}`));
  return { percent: Math.round((mastered.size / (total * students.length)) * 100), students: students.length };
}
