import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { getAttempts, type AttemptRow } from "@/lib/results/queries";
import { PARAM_KEYS, flatten } from "@/lib/results/types";
import { Card, EmptyState, LinkButton, PageTitle, Pill } from "@/components/ui";
import { ScoreLines } from "@/components/charts/LazyCharts";
import { CompareChooser } from "./CompareChooser";

export const dynamic = "force-dynamic";
export const metadata = { title: "Results" };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ exercise?: string; unit?: string }> }) {
  const q = await searchParams;
  const s = await requireStudent();
  const settings = await getSettings();
  const all = await getAttempts(s.userId, { exerciseId: q.exercise, unitId: q.unit });

  if (all.length === 0) {
    return (
      <div className="space-y-4">
        <PageTitle title={t("results.title")} />
        <EmptyState title={t("results.empty")} text={t("results.emptyText")} action={<LinkButton href="/learn">{t("results.goLearn")}</LinkButton>} />
      </div>
    );
  }

  const groups = new Map<string, AttemptRow[]>();
  for (const a of all) groups.set(a.exerciseId, [...(groups.get(a.exerciseId) ?? []), a]);

  return (
    <div className="space-y-6">
      <PageTitle title={t("results.title")} subtitle={t("results.subtitle")} />
      {[...groups.entries()].map(([exerciseId, rows]) => {
        const confirmed = rows.filter((r) => r.values).sort((a, b) => a.attempt - b.attempt);
        let best = -1;
        const points = confirmed.map((a) => {
          const f = flatten(a.values!);
          const isBest = f.total_score != null && f.total_score > best;
          if (f.total_score != null) best = Math.max(best, f.total_score);
          return { attempt: a.attempt, total: f.total_score, best: isBest && a.attempt > 1, ...Object.fromEntries(PARAM_KEYS.map((k) => [`${k}_score`, f[`${k}_score`] as number | null])) };
        });
        return (
          <section key={exerciseId} className="space-y-3" aria-label={rows[0].exerciseTitle}>
            <h2 className="text-lg font-bold">{rows[0].exerciseTitle}</h2>
            {confirmed.length > 1 ? (
              <Card>
                <ScoreLines points={points} passing={settings.exercise_passing_score} />
              </Card>
            ) : null}
            {confirmed.length > 1 ? <CompareChooser options={confirmed.map((c) => ({ id: c.id, label: t("results.attemptTotal", { n: c.attempt, total: c.total ?? "-" }) }))} /> : null}
            <ul className="space-y-2">
              {rows.map((r) => (
                <li key={r.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold">{t("results.attemptN", { n: r.attempt })}</p>
                      <p className="text-sm text-muted">{new Date(r.createdAt).toLocaleString("en-IN")}</p>
                      {r.status === "rejected" ? <p className="text-sm text-muted">{t("results.notRead")}</p> : null}
                    </div>
                    <div className="flex items-center gap-3">
                      {r.total != null ? <span className="text-2xl font-bold">{r.total}</span> : null}
                      {r.status === "needs_review" || r.status === "processing" ? (
                        <Link href={`/results/${r.id}/review`} className="font-semibold text-primary underline">
                          {t("results.finishReview")}
                        </Link>
                      ) : r.status === "rejected" ? (
                        <Pill tone="warn">{t("results.rejected")}</Pill>
                      ) : (
                        <Link href={`/results/${r.id}`} className="font-semibold text-primary underline">
                          {t("results.view")}
                        </Link>
                      )}
                    </div>
                  </Card>
                </li>
              ))}
            </ul>
            <LinkButton href={`/results/upload/${exerciseId}`} variant="secondary">
              {t("result.another")}
            </LinkButton>
          </section>
        );
      })}
    </div>
  );
}
