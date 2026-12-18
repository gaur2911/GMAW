import { t } from "@/lib/i18n";
import { loadUnitForStudent } from "@/lib/unitAccess";
import { getSettings } from "@/lib/settings";
import { PageTitle } from "@/components/ui";
import { QuizGate } from "@/components/QuizGate";

export const dynamic = "force-dynamic";

export default async function UnitQuizPage({ params }: { params: Promise<{ unitId: string }> }) {
  const { unitId } = await params;
  const { unit } = await loadUnitForStudent(unitId);
  const settings = await getSettings();
  return (
    <div className="space-y-4">
      <PageTitle title={t("quiz.unitTitle", { title: unit.title })} />
      <QuizGate
        intro={t("quiz.unitIntro", { n: settings.mastery_threshold })}
        startLabel={t("quiz.start")}
        runner={{ start: { kind: "unit", unitId }, backHref: `/learn/${unitId}`, backLabel: t("quiz.backToUnit") }}
      />
    </div>
  );
}
