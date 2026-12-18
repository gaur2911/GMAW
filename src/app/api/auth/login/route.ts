import { NextResponse, after } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { admin } from "@/lib/supabase/admin";
import { usernameToEmail } from "@/lib/env";
import { readJson, jsonError } from "@/lib/http";
import { logEvent } from "@/lib/events";

const Body = z.object({ username: z.string().min(1).max(120), password: z.string().min(1).max(200) });

/** Signs a teacher (e-mail) or student (roll number) in and tells the browser where to go next. */
export async function POST(req: Request) {
  const parsed = await readJson(req, Body);
  if ("error" in parsed) return parsed.error;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(parsed.data.username),
    password: parsed.data.password,
  });
  if (error || !data.user) return jsonError("The username or password is not correct.", 401);

  const { data: profile } = await admin().from("profiles").select("role, active, must_change_password").eq("id", data.user.id).maybeSingle();
  if (!profile || !profile.active) {
    await supabase.auth.signOut();
    return jsonError("This account is not active. Please ask your teacher.", 403);
  }
  if (profile.role === "student") {
    const id = data.user.id;
    after(() => logEvent(id, "login", {})); // do not make the student wait for the log entry
  }

  const next = profile.role === "teacher" ? "/teacher/analytics" : profile.must_change_password ? "/change-password" : "/home";
  return NextResponse.json({ next });
}
