import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";

/** Marks an unanswered question as handled (for example after adding a document that covers it). */
export async function PATCH(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("teacher");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  await admin().from("unanswered_questions").update({ resolved: true }).eq("id", id);
  return NextResponse.json({ ok: true });
}
