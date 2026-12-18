import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { readJson, jsonError } from "@/lib/http";
import { getUnit, updateProgress } from "@/lib/progress";
import { awardDailyPractice, awardPoints, evaluateBadges } from "@/lib/gamification";
import { POINTS } from "@/lib/gamification/config";
import { dayKey } from "@/lib/gamification/config";
import { logEvent } from "@/lib/events";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("theory_done"), unitId: z.string().uuid(), seconds: z.number().int().min(0).max(7200).optional() }),
  z.object({ action: z.literal("theory_time"), unitId: z.string().uuid(), seconds: z.number().int().min(1).max(7200) }),
  z.object({ action: z.literal("unit_start"), unitId: z.string().uuid() }),
  z.object({ action: z.literal("checklist"), exerciseId: z.string().uuid() }),
]);

/** Records learning progress (theory read, time on page, safety checklist) and the points that go with it. */
export async function POST(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const studentId = auth.session.userId;
  const body = parsed.data;
  let newBadges: string[] = [];

  if (body.action === "checklist") {
    const { data: ex } = await admin().from("exercises").select("id, unit_id").eq("id", body.exerciseId).maybeSingle();
    if (!ex) return jsonError("Exercise not found.", 404);
    const unit = await getUnit(ex.unit_id as string);
    if (!unit) return jsonError("Exercise not found.", 404);
    await admin().from("checklist_completions").insert({ student_id: studentId, exercise_id: ex.id });
    await updateProgress(studentId, unit, { checklist_done: true });
    await awardPoints(studentId, "checklist", POINTS.checklist, { dedupeKey: `checklist:${ex.id}:${dayKey()}` });
    await logEvent(studentId, "checklist_done", { exercise_id: ex.id });
    await awardDailyPractice(studentId);
    newBadges = await evaluateBadges(studentId);
    return NextResponse.json({ ok: true, newBadges });
  }

  const unit = await getUnit(body.unitId);
  if (!unit) return jsonError("Unit not found.", 404);

  if (body.action === "unit_start") {
    await updateProgress(studentId, unit, {});
    await logEvent(studentId, "unit_start", { unit_id: unit.id });
    return NextResponse.json({ ok: true });
  }
  if (body.action === "theory_time") {
    await updateProgress(studentId, unit, { theory_seconds_add: body.seconds });
    await logEvent(studentId, "theory_time", { unit_id: unit.id, seconds: body.seconds });
    return NextResponse.json({ ok: true });
  }
  await updateProgress(studentId, unit, { theory_done: true, theory_seconds_add: body.seconds ?? 0 });
  await logEvent(studentId, "theory_done", { unit_id: unit.id });
  await awardDailyPractice(studentId);
  return NextResponse.json({ ok: true });
}
