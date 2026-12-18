import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson, jsonError } from "@/lib/http";
import { confirmSubmission } from "@/lib/results/service";
import { ResultValuesSchema } from "@/lib/results/types";

const Body = z.object({ values: ResultValuesSchema });

/** Step 3: the student checks (and may correct) the numbers, then confirms. Only confirmed data is used for charts and research. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const auth = await apiSession("student");
  if ("error" in auth) return auth.error;
  const { id } = await ctx.params;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const r = await confirmSubmission(auth.session.student!, id, parsed.data.values);
  if (!r.ok) return jsonError(r.error, r.status);
  return NextResponse.json(r);
}
