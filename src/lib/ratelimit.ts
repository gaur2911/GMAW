import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";

/**
 * Per-student rate limiting backed by the database (works on serverless hosting,
 * where in-memory counters would reset between requests).
 */
export async function rateLimit(
  studentId: string,
  bucket: string,
  max: number,
  windowSeconds: number,
): Promise<{ ok: true } | { ok: false; retryAfterSeconds: number }> {
  const db = admin();
  const since = new Date(Date.now() - windowSeconds * 1000).toISOString();
  const { data, error } = await db
    .from("rate_limit_hits")
    .select("created_at")
    .eq("student_id", studentId)
    .eq("bucket", bucket)
    .gte("created_at", since)
    .order("created_at", { ascending: true });
  if (error) return { ok: true }; // fail open: a logging problem should not lock students out
  if ((data?.length ?? 0) >= max) {
    const oldest = new Date(data![0].created_at as string).getTime();
    const retry = Math.max(1, Math.ceil((oldest + windowSeconds * 1000 - Date.now()) / 1000));
    return { ok: false, retryAfterSeconds: retry };
  }
  await db.from("rate_limit_hits").insert({ student_id: studentId, bucket });
  if (Math.random() < 0.02) {
    await db.from("rate_limit_hits").delete().lt("created_at", new Date(Date.now() - 86_400_000).toISOString());
  }
  return { ok: true };
}

export async function tutorRateLimit(studentId: string) {
  const s = await getSettings();
  return rateLimit(studentId, "tutor", s.tutor_rate_limit_per_min, 60);
}

export async function uploadRateLimit(studentId: string) {
  const s = await getSettings();
  return rateLimit(studentId, "upload", s.upload_rate_limit_per_hour, 3600);
}

/** Tokens a student has used in the last 24 hours. */
export async function tokensUsedToday(studentId: string): Promise<number> {
  const since = new Date(Date.now() - 86_400_000).toISOString();
  const { data } = await admin()
    .from("llm_usage")
    .select("input_tokens, output_tokens")
    .eq("student_id", studentId)
    .gte("created_at", since);
  return (data ?? []).reduce((sum, r) => sum + (r.input_tokens as number) + (r.output_tokens as number), 0);
}

export async function withinTokenBudget(studentId: string): Promise<boolean> {
  const s = await getSettings();
  return (await tokensUsedToday(studentId)) < s.daily_token_budget;
}
