import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError } from "@/lib/http";
import { uploadRateLimit } from "@/lib/ratelimit";
import { createSubmission } from "@/lib/results/service";

const Body = z.object({ exerciseId: z.string().uuid(), imageCount: z.number().int().min(0).max(6) });

/** Step 1 of a result upload: create the submission and hand out one-time upload links for its images (0 images = manual entry). */
export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;

  const limit = await uploadRateLimit(auth.session.userId);
  if (!limit.ok) return jsonError(`You have uploaded a lot in the last hour. Please try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`, 429);

  const r = await createSubmission(auth.session.student!, parsed.data.exerciseId, parsed.data.imageCount);
  if (!r.ok) return jsonError(r.error, r.status);
  return NextResponse.json(r);
}
