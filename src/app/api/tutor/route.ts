import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError } from "@/lib/http";
import { tutorRateLimit } from "@/lib/ratelimit";
import { handleTutorMessage, TutorUnavailable } from "@/lib/tutor";

export const maxDuration = 120;

const Body = z.object({
  text: z.string().min(1).max(1200),
  conversationId: z.string().uuid().nullish(),
  unitId: z.string().uuid().nullish(),
});

export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const studentId = auth.session.userId;

  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;

  const limit = await tutorRateLimit(studentId);
  if (!limit.ok) {
    return jsonError(`You are asking quickly. Please wait ${limit.retryAfterSeconds} seconds and try again.`, 429);
  }

  try {
    const out = await handleTutorMessage({ studentId, text: parsed.data.text, conversationId: parsed.data.conversationId, unitId: parsed.data.unitId });
    return NextResponse.json(out);
  } catch (e) {
    if (e instanceof TutorUnavailable) return jsonError(e.message, 503);
    console.error("tutor error", e);
    return jsonError("Something went wrong. Please try again.", 500);
  }
}
