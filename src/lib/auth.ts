import { cache } from "react";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { admin } from "@/lib/supabase/admin";

export interface Profile {
  id: string;
  role: "teacher" | "student";
  display_name: string | null;
  username: string | null;
  must_change_password: boolean;
  active: boolean;
}

export interface StudentRow {
  id: string;
  roll_number: string;
  full_name: string;
  batch: string | null;
  research_id: string;
  pretest_form: "A" | "B";
  profile_data: Record<string, unknown>;
  consented_at: string | null;
}

export interface Session {
  userId: string;
  profile: Profile;
  student: StudentRow | null;
}

/**
 * Who is logged in? Returns null for visitors.
 *
 * Speed notes (this runs on almost every request):
 *  - The login token is checked LOCALLY with the project's public signing key (getClaims), so no call
 *    to Supabase's login service is needed. (getUser would cost one network round trip each time.)
 *  - The profile and the student row come back in ONE database query.
 *  - React's cache() makes the layout and the page share one lookup per request.
 * The profile is still read from the database every time, so a deactivated account stops working at once.
 */
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) return null;

  const { data: row } = await admin().from("profiles").select("*, students(*)").eq("id", userId).maybeSingle();
  if (!row || !row.active) return null;

  const { students, ...profile } = row as Profile & { students: StudentRow | StudentRow[] | null };
  const student = Array.isArray(students) ? (students[0] ?? null) : (students ?? null);
  return { userId, profile: profile as Profile, student: profile.role === "student" ? student : null };
});

/** Page guard: teacher only. */
export async function requireTeacher(): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.profile.role !== "teacher") redirect("/home");
  return s;
}

/** Page guard: a student who has changed the first password and given consent. */
export async function requireStudent(opts: { allowIncomplete?: boolean } = {}): Promise<Session & { student: StudentRow }> {
  const s = await getSession();
  if (!s) redirect("/login");
  if (s.profile.role !== "student" || !s.student) redirect("/teacher/analytics");
  if (!opts.allowIncomplete) {
    if (s.profile.must_change_password) redirect("/change-password");
    if (!s.student.consented_at) redirect("/consent");
  }
  return s as Session & { student: StudentRow };
}

/** API guard. Returns the session or a ready-made error response. */
export async function apiSession(
  role: "teacher" | "student",
  opts: { allowIncomplete?: boolean } = {},
): Promise<{ session: Session & { student: StudentRow | null } } | { error: NextResponse }> {
  const s = await getSession();
  if (!s) return { error: NextResponse.json({ error: "Please sign in." }, { status: 401 }) };
  if (s.profile.role !== role) return { error: NextResponse.json({ error: "Not allowed." }, { status: 403 }) };
  if (role === "student") {
    if (!s.student) return { error: NextResponse.json({ error: "Not allowed." }, { status: 403 }) };
    if (!opts.allowIncomplete && (s.profile.must_change_password || !s.student.consented_at)) {
      return { error: NextResponse.json({ error: "Please finish first-time setup." }, { status: 403 }) };
    }
  }
  return { session: s };
}
