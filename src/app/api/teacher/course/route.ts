import { NextResponse, after } from "next/server";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { enqueueCourseGeneration, runWorkerTick } from "@/lib/jobs";

export const maxDuration = 300;

/**
 * The one operational control the teacher has over the course. It never rebuilds the default course: it only
 * writes add-on lessons for uploaded documents that have none yet (and retries any that failed). If there is no
 * course yet, it builds the default course.
 */
export async function POST() {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const db = admin();
  // Drop a stuck "generating" version marker (only exists before the default course is built).
  await db.from("course_versions").update({ status: "failed", notes: "Superseded by a manual re-run" }).eq("status", "generating");
  // Documents whose add-on lessons failed or were skipped are tried again.
  await db.from("documents").update({ addon_status: null, addon_note: null }).in("addon_status", ["failed", "skipped"]);
  await enqueueCourseGeneration("manual re-run");
  after(() => runWorkerTick());
  return NextResponse.json({ ok: true });
}
