import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { ensureFeedback } from "@/lib/results/service";

export const maxDuration = 120;

/** Creates (once) and returns the AI feedback for a saved result. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const r = await ensureFeedback(auth.session.student!, id);
  if (!r.ok) return jsonError(r.error, r.status);
  return NextResponse.json({ feedback: r.feedback });
}
