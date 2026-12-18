import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { readJson } from "@/lib/http";
import { logEvent } from "@/lib/events";

const Body = z.object({ type: z.enum(["page_view"]), path: z.string().max(200) });

/** Client-originated research events. Only a short allow-list of types is accepted. */
export async function POST(req: Request) {
  const auth = await apiSession("student", { allowIncomplete: true });
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  await logEvent(auth.session.userId, parsed.data.type, { path: parsed.data.path.replace(/[0-9a-f]{8}-[0-9a-f-]{27}/g, ":id") });
  return NextResponse.json({ ok: true });
}
