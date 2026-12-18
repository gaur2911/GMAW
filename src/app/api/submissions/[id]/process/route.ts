import { NextResponse } from "next/server";
import { apiSession } from "@/lib/auth";
import { jsonError } from "@/lib/http";
import { processSubmission } from "@/lib/results/service";

export const maxDuration = 120;

/** Step 2: read the uploaded pictures with the vision model. */
export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const r = await processSubmission(auth.session.student!, id);
  if (!r.ok) return jsonError(r.error, r.status);
  return NextResponse.json(r);
}
