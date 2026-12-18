import Link from "next/link";
import { t } from "@/lib/i18n";
import { loadUnitForStudent } from "@/lib/unitAccess";
import { Card, PageTitle, Pill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function UnitHub({ params }: { params: Promise<{ unitId: string }> }) {
  const { unitId } = await params;
  const { unit, exercise } = await loadUnitForStudent(unitId);

  const steps = [
    { href: `/learn/${unitId}/theory`, title: t("unit.step.theory"), text: t("unit.step.theoryText"), done: unit.theory_done },
    { href: `/learn/${unitId}/quiz`, title: t("unit.step.quiz"), text: t("unit.step.quizText"), done: unit.quiz_mastered, extra: unit.best_quiz_score != null ? t("unit.best", { n: Math.round(unit.best_quiz_score) }) : null },
    ...(exercise
      ? [{ href: `/learn/${unitId}/exercise`, title: t("unit.step.exercise"), text: t("unit.step.exerciseText"), done: unit.exercise_done }]
      : []),
    ...(exercise ? [{ href: `/results?unit=${unitId}`, title: t("unit.step.results"), text: t("unit.step.resultsText"), done: false }] : []),
  ];

  return (
    <div className="space-y-4">
      <PageTitle title={unit.title} subtitle={unit.summary ?? undefined} />
      {unit.objectives.length > 0 ? (
        <Card>
          <h2 className="mb-1 font-semibold">{t("unit.objectives")}</h2>
          <ul className="list-disc space-y-1 pl-5">
            {unit.objectives.map((o) => (
              <li key={o}>{o}</li>
            ))}
          </ul>
        </Card>
      ) : null}
      <ol className="space-y-3">
        {steps.map((st, i) => (
          <li key={st.href}>
            <Link href={st.href} className="flex min-h-16 items-center gap-3 rounded-2xl border border-border bg-surface p-4 hover:bg-surface-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-fg">{i + 1}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-lg font-semibold">{st.title}</span>
                <span className="block text-sm text-muted">{st.text}</span>
              </span>
              <span className="flex flex-col items-end gap-1">
                {st.done ? <Pill tone="success">{t("unit.done")}</Pill> : null}
                {"extra" in st && st.extra ? <span className="text-sm text-muted">{st.extra}</span> : null}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
