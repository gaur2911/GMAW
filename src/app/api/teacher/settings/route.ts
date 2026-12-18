import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { getSettings, saveSettings } from "@/lib/settings";

const Survey = z.object({ enabled: z.boolean(), available_from: z.string().nullish() });

const Body = z.object({
  mastery_threshold: z.number().min(1).max(100).optional(),
  exercise_passing_score: z.number().min(1).max(100).optional(),
  leaderboard_enabled: z.boolean().optional(),
  retention_quiz_days: z.number().int().min(1).max(365).optional(),
  daily_token_budget: z.number().int().min(1000).max(5_000_000).optional(),
  tutor_rate_limit_per_min: z.number().int().min(1).max(60).optional(),
  upload_rate_limit_per_hour: z.number().int().min(1).max(200).optional(),
  extraction_confidence_threshold: z.number().min(0.3).max(0.99).optional(),
  class_overlay_enabled: z.boolean().optional(),
  survey_schedule: z.record(z.string(), Survey).optional(),
});

/** System settings. These never change course content: the teacher does not author it. */
export async function GET() {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  return NextResponse.json(await getSettings(true));
}

export async function PUT(req: Request) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  await saveSettings(parsed.data);
  return NextResponse.json(await getSettings(true));
}
