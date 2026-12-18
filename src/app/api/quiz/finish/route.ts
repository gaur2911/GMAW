import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError } from "@/lib/http";
import { finishAttempt } from "@/lib/quiz/service";

const Body = z.object({ attemptId: z.string().uuid() });

export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const result = await finishAttempt(auth.session.student!, parsed.data.attemptId);
  if ("error" in result) return jsonError(result.error, result.status);
  return NextResponse.json(result);
}
