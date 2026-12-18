import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { admin } from "@/lib/supabase/admin";
import { readJson, jsonError } from "@/lib/http";
import { logEvent } from "@/lib/events";

const Body = z.object({ password: z.string().min(8, "must be at least 8 characters").max(100) });

/** A student sets their own password (required after the first login and after a reset). */
export async function POST(req: Request) {
  const auth = await apiSession("student", { allowIncomplete: true });
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return jsonError(error.message, 400);

  await admin().from("profiles").update({ must_change_password: false }).eq("id", auth.session.userId);
  await logEvent(auth.session.userId, "password_change", {});
  return NextResponse.json({ ok: true });
}
