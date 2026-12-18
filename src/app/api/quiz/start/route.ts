import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError } from "@/lib/http";
import { startAttempt } from "@/lib/quiz/service";

const Body = z.object({
  kind: z.enum(["unit", "practice", "weakness", "pre", "post", "retention"]),
  unitId: z.string().uuid().nullish(),
  topic: z.string().max(80).nullish(),
});

export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const result = await startAttempt(auth.session.student!, parsed.data);
  if (!result.ok) return jsonError(result.error, result.status);
  return NextResponse.json(result);
}
