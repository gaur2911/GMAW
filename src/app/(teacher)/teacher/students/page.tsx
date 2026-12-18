import { admin } from "@/lib/supabase/admin";
import { t } from "@/lib/i18n";
import { PageTitle } from "@/components/ui";
import { StudentsManager, type StudentRowView } from "./StudentsManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Students" };

export default async function StudentsPage() {
  const db = admin();
  const [{ data: students }, { data: profiles }, { data: events }] = await Promise.all([
    db.from("students").select("id, roll_number, full_name, batch, research_id, consented_at, created_at").order("research_id"),
    db.from("profiles").select("id, active, must_change_password").eq("role", "student"),
    db.from("events").select("student_id, created_at").not("student_id", "is", null).order("created_at", { ascending: false }).limit(5000),
  ]);
  const { data: consents } = await db.from("consent_records").select("student_id, agreed").eq("agreed", false);
  const declined = new Set((consents ?? []).map((c) => c.student_id as string));
  const prof = new Map((profiles ?? []).map((p) => [p.id as string, p]));
  const lastSeen = new Map<string, string>();
  for (const e of events ?? []) if (!lastSeen.has(e.student_id as string)) lastSeen.set(e.student_id as string, e.created_at as string);

  const rows: StudentRowView[] = (students ?? []).map((s) => ({
    id: s.id as string,
    roll_number: s.roll_number as string,
    full_name: s.full_name as string,
    batch: (s.batch as string) ?? "",
    research_id: s.research_id as string,
    consented: !!s.consented_at,
    declined: declined.has(s.id as string),
    active: prof.get(s.id as string)?.active ?? true,
    first_login_pending: prof.get(s.id as string)?.must_change_password ?? false,
    last_active: lastSeen.get(s.id as string) ?? null,
  }));

  return (
    <>
      <PageTitle title={t("students.title")} subtitle={t("students.subtitle")} />
      <StudentsManager initial={rows} />
    </>
  );
}
