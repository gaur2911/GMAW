import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { PARAM_KEYS, flatten, type ResultValues } from "@/lib/results/types";

export interface AttemptRow {
  id: string;
  exerciseId: string;
  exerciseTitle: string;
  unitId: string;
  attempt: number;
  status: string;
  createdAt: string;
  rejectReason: string | null;
  values: ResultValues | null; // confirmed values only
  total: number | null;
}

/** All of one student's submissions (newest first), with confirmed values where they exist. */
export async function getAttempts(studentId: string, filter: { exerciseId?: string; unitId?: string } = {}): Promise<AttemptRow[]> {
  const db = admin();
  let q = db
    .from("exercise_submissions")
    .select("id, exercise_id, unit_id, attempt_number, status, created_at, reject_reason, exercises(title)")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false });
  if (filter.exerciseId) q = q.eq("exercise_id", filter.exerciseId);
  if (filter.unitId) q = q.eq("unit_id", filter.unitId);
  const { data: subs } = await q;
  const ids = (subs ?? []).map((s) => s.id as string);
  const { data: results } = ids.length
    ? await db.from("extracted_results").select("submission_id, final_values").in("submission_id", ids).eq("student_confirmed", true)
    : { data: [] as { submission_id: string; final_values: ResultValues }[] };
  const byId = new Map((results ?? []).map((r) => [r.submission_id as string, r.final_values as ResultValues]));

  return (subs ?? []).map((s) => {
    const values = byId.get(s.id as string) ?? null;
    return {
      id: s.id as string,
      exerciseId: s.exercise_id as string,
      exerciseTitle: ((s as unknown as { exercises: { title: string } | null }).exercises?.title as string) ?? "Exercise",
      unitId: s.unit_id as string,
      attempt: s.attempt_number as number,
      status: s.status as string,
      createdAt: s.created_at as string,
      rejectReason: (s.reject_reason as string) ?? null,
      values,
      total: values ? flatten(values).total_score : null,
    };
  });
}

/** Anonymous class average per technique parameter (latest confirmed attempt of each student). Needs at least 3 students. */
export async function classAverage(exerciseId: string): Promise<{ total: number; params: Record<string, number>; students: number } | null> {
  const settings = await getSettings();
  if (!settings.class_overlay_enabled) return null;
  const db = admin();
  const { data: subs } = await db
    .from("exercise_submissions")
    .select("id, student_id, created_at")
    .eq("exercise_id", exerciseId)
    .in("status", ["confirmed", "manual"])
    .order("created_at", { ascending: false });
  const latest = new Map<string, string>();
  for (const s of subs ?? []) if (!latest.has(s.student_id as string)) latest.set(s.student_id as string, s.id as string);
  if (latest.size < 3) return null;
  const { data: res } = await db.from("extracted_results").select("final_values").in("submission_id", [...latest.values()]).eq("student_confirmed", true);
  const rows = (res ?? []).map((r) => r.final_values as ResultValues);
  if (rows.length < 3) return null;
  const avg = (xs: (number | null)[]) => {
    const n = xs.filter((x): x is number => typeof x === "number");
    return n.length ? Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 10) / 10 : 0;
  };
  const params: Record<string, number> = {};
  for (const k of PARAM_KEYS) params[k] = avg(rows.map((v) => v.technique[k].score));
  return { total: avg(rows.map((v) => v.total_score)), params, students: rows.length };
}
