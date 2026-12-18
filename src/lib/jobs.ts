import { admin } from "@/lib/supabase/admin";
import { env } from "@/lib/env";

/**
 * Background job queue (a "jobs" table plus a worker).
 *
 * Why: reading a 100-page PDF or generating a whole course takes minutes, longer than a
 * normal web request may last. Work is therefore split into resumable steps. Each worker
 * run does as much as fits in its time budget, saves its progress in job.state, and the job
 * goes back to the queue until it reports `done`.
 *
 * Workers are started by:
 *   - the request that created the job (after the response is sent),
 *   - the teacher's Knowledge Base page while it is open (POST /api/worker/tick),
 *   - `npm run worker` or a cron call with WORKER_SECRET.
 */

export type JobType = "ingest_document" | "generate_course";

export interface Job {
  id: string;
  type: JobType;
  payload: Record<string, unknown>;
  state: Record<string, unknown>;
  status: "queued" | "running" | "done" | "failed";
  progress: number;
  message: string | null;
  attempts: number;
  document_id: string | null;
}

export interface JobCtx {
  /** Milliseconds left in this worker run. Handlers should stop and return done:false before it hits zero. */
  timeLeft(): number;
}

export interface JobResult {
  done: boolean;
  progress?: number;
  message?: string;
  state?: Record<string, unknown>;
  delaySeconds?: number;
}

/** Throw this for problems that retrying cannot fix (for example an unreadable file). */
export class FatalJobError extends Error {}

const MAX_FAILURES = 3;

export async function enqueueJob(type: JobType, payload: Record<string, unknown> = {}, documentId?: string, delaySeconds = 0) {
  const { data, error } = await admin()
    .from("jobs")
    .insert({
      type,
      payload,
      document_id: documentId ?? null,
      run_after: new Date(Date.now() + delaySeconds * 1000).toISOString(),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

/** Ask for a fresh course generation. Several quick uploads collapse into one run. */
export async function enqueueCourseGeneration(reason: string) {
  const db = admin();
  const { data } = await db.from("jobs").select("id").eq("type", "generate_course").eq("status", "queued").limit(1);
  if (data && data.length > 0) return data[0].id as string;
  return enqueueJob("generate_course", { reason }, undefined, 10);
}

async function loadHandler(type: JobType) {
  if (type === "ingest_document") return (await import("@/lib/ingest/pipeline")).ingestDocumentJob;
  return (await import("@/lib/course/generate")).generateCourseJob;
}

async function onFatal(job: Job, message: string) {
  if (job.type === "ingest_document" && job.document_id) {
    await admin().from("documents").update({ status: "failed", status_detail: message, updated_at: new Date().toISOString() }).eq("id", job.document_id);
  }
  if (job.type === "generate_course") {
    await admin()
      .from("course_versions")
      .update({ status: "failed", notes: message, finished_at: new Date().toISOString() })
      .eq("status", "generating");
  }
  if (job.type === "generate_course") {
    // Add-on lessons that were being written are cleaned up; the default course is never touched.
    await (await import("@/lib/course/addon")).markAddonFailed(message);
  }
}

/** Runs queued jobs until the time budget is used up. Safe to call from several places at once. */
export async function runWorkerTick(budgetMs = env.workerBudgetMs): Promise<{ ran: number }> {
  const db = admin();
  const deadline = Date.now() + budgetMs;
  let ran = 0;

  while (deadline - Date.now() > 20_000) {
    const { data: claimed, error } = await db.rpc("claim_job");
    if (error || !claimed || !claimed.id) break;
    const job = claimed as Job;
    ran++;

    const ctx: JobCtx = { timeLeft: () => deadline - Date.now() };
    const failures = Number((job.state as { failures?: number }).failures ?? 0);
    try {
      const handler = await loadHandler(job.type);
      const result = await handler(job, ctx);
      if (result.done) {
        await db
          .from("jobs")
          .update({ status: "done", progress: 100, message: result.message ?? "Done", finished_at: new Date().toISOString(), state: { ...job.state, ...(result.state ?? {}), failures: 0 }, locked_at: null })
          .eq("id", job.id);
      } else {
        await db
          .from("jobs")
          .update({
            status: "queued",
            progress: result.progress ?? job.progress,
            message: result.message ?? job.message,
            state: { ...job.state, ...(result.state ?? {}), failures: 0 },
            run_after: new Date(Date.now() + (result.delaySeconds ?? 0) * 1000).toISOString(),
            locked_at: null,
          })
          .eq("id", job.id);
      }
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      const fatal = e instanceof FatalJobError || failures + 1 >= MAX_FAILURES;
      if (fatal) {
        await db
          .from("jobs")
          .update({ status: "failed", error: message, message: "Failed", finished_at: new Date().toISOString(), locked_at: null })
          .eq("id", job.id);
        await onFatal(job, message);
      } else {
        await db
          .from("jobs")
          .update({
            status: "queued",
            error: message,
            state: { ...job.state, failures: failures + 1 },
            run_after: new Date(Date.now() + 30_000).toISOString(),
            locked_at: null,
          })
          .eq("id", job.id);
      }
    }
  }
  return { ran };
}
