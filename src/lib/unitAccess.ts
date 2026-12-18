import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { getCourse } from "@/lib/progress";
import { admin } from "@/lib/supabase/admin";

/** Loads a unit page's data and enforces the unlock rule. Locked units send the student back to the list. */
export async function loadUnitForStudent(unitId: string) {
  const s = await requireStudent();
  const course = await getCourse(s.userId);
  if (!course) notFound();
  const unit = course.allUnits.find((u) => u.id === unitId);
  if (!unit) notFound();
  if (unit.status === "locked") redirect("/learn");
  const { data: exercise } = await admin().from("exercises").select("*").eq("unit_id", unitId).eq("grounded", true).maybeSingle();
  return { session: s, course, unit, exercise };
}
