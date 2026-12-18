import { admin } from "@/lib/supabase/admin";

/**
 * System settings (stored in the app_settings table, changed by the teacher
 * on the Settings page). These are NOT authoring controls: they never change course content.
 */
export interface Settings {
  mastery_threshold: number; // % needed on a unit quiz to unlock the next unit
  exercise_passing_score: number; // total score out of 100 that counts as a pass
  leaderboard_enabled: boolean;
  retention_quiz_days: number;
  daily_token_budget: number; // per student per 24h
  tutor_rate_limit_per_min: number;
  upload_rate_limit_per_hour: number;
  extraction_confidence_threshold: number; // below this a field goes to the review screen
  class_overlay_enabled: boolean;
  survey_schedule: Record<string, { enabled: boolean; available_from?: string | null }>;
}

export const DEFAULT_SETTINGS: Settings = {
  mastery_threshold: 70,
  exercise_passing_score: 90,
  leaderboard_enabled: false,
  retention_quiz_days: 14,
  daily_token_budget: 200000,
  tutor_rate_limit_per_min: 8,
  upload_rate_limit_per_hour: 30,
  extraction_confidence_threshold: 0.75,
  class_overlay_enabled: true,
  survey_schedule: {
    sus: { enabled: false },
    nasa_tlx: { enabled: false },
    imi: { enabled: false },
    needs: { enabled: false },
  },
};

let cache: { at: number; value: Settings } | null = null;

export async function getSettings(force = false): Promise<Settings> {
  if (!force && cache && Date.now() - cache.at < 30_000) return cache.value;
  const { data } = await admin().from("app_settings").select("key, value");
  const merged: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const row of data ?? []) merged[row.key as string] = row.value;
  const value = merged as unknown as Settings;
  cache = { at: Date.now(), value };
  return value;
}

export async function saveSettings(patch: Partial<Settings>): Promise<void> {
  const rows = Object.entries(patch).map(([key, value]) => ({ key, value, updated_at: new Date().toISOString() }));
  if (rows.length === 0) return;
  const { error } = await admin().from("app_settings").upsert(rows);
  if (error) throw new Error(error.message);
  cache = null;
}
