import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { readJson } from "@/lib/http";

const Patch = z.object({ leaderboard_optin: z.boolean() });

/**
 * Student preferences. Right now: opting in to the (optional) class board.
 * There is deliberately no student-side "delete my data": a teacher removes a participant's data
 * on request (Teacher > Students > Delete data).
 */
export async function PATCH(req: Request) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Patch);
  if ("error" in parsed) return parsed.error;
  const profile = { ...(auth.session.student!.profile_data ?? {}), leaderboard_optin: parsed.data.leaderboard_optin };
  await admin().from("students").update({ profile_data: profile }).eq("id", auth.session.userId);
  return NextResponse.json({ ok: true });
}
