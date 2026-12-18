import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { SURVEYS } from "@/lib/surveys/definitions";

/** Surveys the teacher has switched on (and whose start date has passed) that this student has not answered yet. */
export async function pendingSurveys(studentId: string): Promise<{ key: string; title: string }[]> {
  const settings = await getSettings();
  const { data } = await admin().from("survey_responses").select("survey_key").eq("student_id", studentId);
  const done = new Set((data ?? []).map((r) => r.survey_key as string));
  const now = Date.now();
  return Object.entries(settings.survey_schedule ?? {})
    .filter(([key, v]) => v.enabled && SURVEYS[key] && !done.has(key) && (!v.available_from || new Date(v.available_from).getTime() <= now))
    .map(([key]) => ({ key, title: SURVEYS[key].title }));
}
