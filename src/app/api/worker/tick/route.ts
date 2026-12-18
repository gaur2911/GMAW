import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { env } from "@/lib/env";
import { runWorkerTick } from "@/lib/jobs";

export const maxDuration = 300;

/**
 * Runs queued background jobs (ingestion, course generation).
 * Allowed for: a logged-in teacher (the Knowledge Base page calls this while it is open),
 * or any caller that sends the WORKER_SECRET header (cron or `npm run worker`).
 */
export async function POST(req: Request) {
  const secret = env.workerSecret;
  const provided = req.headers.get("x-worker-secret");
  const bySecret = !!secret && provided === secret;
  if (!bySecret) {
    const s = await getSession();
    if (!s || s.profile.role !== "teacher") return NextResponse.json({ error: "Not allowed." }, { status: 403 });
  }
  const result = await runWorkerTick();
  return NextResponse.json(result);
}
