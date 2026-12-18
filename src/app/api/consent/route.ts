import { NextResponse } from "next/server";
import { z } from "zod";
import { apiSession } from "@/lib/auth";
import { admin } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { readJson } from "@/lib/http";
import { logEvent } from "@/lib/events";

const CONSENT_VERSION = "v1";

const Body = z.object({
  agreed: z.boolean(),
  profile: z
    .object({
      year: z.enum(["1", "2", "3", "4"]),
      welding_experience: z.enum(["none", "some", "regular"]),
      ar_vr_experience: z.enum(["none", "some", "regular"]),
      gaming_hours: z.enum(["0", "1-5", "6-15", "16+"]),
    })
    .optional(),
});

/** Records consent and the short background profile. Declining signs the student out and keeps no profile. */
export async function POST(req: Request) {
  const auth = await apiSession("student", { allowIncomplete: true });
  if ("error" in auth) return auth.error;
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;
  const { agreed, profile } = parsed.data;
  const db = admin();
  const id = auth.session.userId;

  await db.from("consent_records").insert({ student_id: id, consent_text_version: CONSENT_VERSION, agreed });
  await logEvent(id, "consent", { agreed });

  if (!agreed) {
    const supabase = await createClient();
    await supabase.auth.signOut();
    return NextResponse.json({ declined: true });
  }
  await db.from("students").update({ consented_at: new Date().toISOString(), profile_data: profile ?? {} }).eq("id", id);
  return NextResponse.json({ ok: true });
}
