import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { loadUnitForStudent } from "@/lib/unitAccess";
import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { PageTitle } from "@/components/ui";
import { ExerciseFlow } from "./ExerciseFlow";

export const dynamic = "force-dynamic";

export default async function ExercisePage({ params }: { params: Promise<{ unitId: string }> }) {
  const { unitId } = await params;
  const { session, unit, exercise } = await loadUnitForStudent(unitId);
  if (!exercise) notFound();
  const settings = await getSettings();
  const { count } = await admin()
    .from("exercise_submissions")
    .select("id", { count: "exact", head: true })
    .eq("student_id", session.userId)
    .eq("exercise_id", exercise.id)
    .neq("status", "rejected");

  return (
    <div className="space-y-4">
      <PageTitle title={exercise.title as string} subtitle={t("exercise.subtitle", { unit: unit.title })} />
      <ExerciseFlow
        exercise={{
          id: exercise.id as string,
          objective: exercise.objective as string,
          setup: exercise.setup as Record<string, string>,
          targets: exercise.targets as { parameter: string; target: string }[],
          machineSteps: exercise.machine_steps as string[],
          analysisChecklist: exercise.analysis_checklist as string[],
        }}
        passingScore={settings.exercise_passing_score}
        attempts={count ?? 0}
      />
    </div>
  );
}
