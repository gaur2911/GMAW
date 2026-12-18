import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { readJson, jsonError } from "@/lib/http";
import { SURVEYS, scoreSurvey, validateResponses } from "@/lib/surveys/definitions";
import { pendingSurveys } from "@/lib/surveys/service";
import { awardPoints, evaluateBadges } from "@/lib/gamification";
import { POINTS } from "@/lib/gamification/config";
import { logEvent } from "@/lib/events";

const Body = z.object({ key: z.enum(["sus", "nasa_tlx", "imi", "needs"]), responses: z.record(z.string(), z.number()) });

/** Saves a finished survey: item level answers plus the computed scores. */
export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const def = SURVEYS[parsed.data.key];
  const studentId = auth.session.userId;

  const pending = await pendingSurveys(studentId);
  if (!pending.some((p) => p.key === def.key)) return jsonError("This survey is not open for you.", 403);
  const problem = validateResponses(def, parsed.data.responses);
  if (problem) return jsonError(problem);

  const responses = Object.fromEntries(def.items.map((i) => [i.id, parsed.data.responses[i.id]]));
  const scores = scoreSurvey(def, responses);
  const { error } = await admin().from("survey_responses").insert({ student_id: studentId, survey_key: def.key, responses, scores });
  if (error) return jsonError(error.message, 500);

  await awardPoints(studentId, "survey", POINTS.survey, { dedupeKey: `survey:${def.key}` });
  await logEvent(studentId, "survey_complete", { survey: def.key });
  await evaluateBadges(studentId);
  return NextResponse.json({ ok: true });
}
