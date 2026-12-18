import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError } from "@/lib/http";
import { recordAnswer } from "@/lib/quiz/service";

const Body = z.object({
  attemptId: z.string().uuid(),
  questionId: z.string().uuid(),
  selected: z.array(z.string().max(10)).max(8),
  confidence: z.number().int().min(1).max(5).nullish(),
  reasonId: z.string().max(10).nullish(),
  reasonConfidence: z.number().int().min(1).max(5).nullish(),
  timeMs: z.number().int().min(0).max(3_600_000).nullish(),
});

/** Marks one answer. Unit quizzes get the verdict and explanation straight away; tests do not. */
export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const result = await recordAnswer(auth.session.userId, parsed.data);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result);
}
