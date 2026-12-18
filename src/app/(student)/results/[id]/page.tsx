import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { getAttempts, classAverage } from "@/lib/results/queries";
import { DEFECT_KEYS, PARAM_KEYS, flatten, type ResultValues } from "@/lib/results/types";
import { Alert, Card, LinkButton, PageTitle, Pill } from "@/components/ui";
import { RadarCard, ScoreLines, TargetBars } from "@/components/charts/LazyCharts";
import { FeedbackPanel } from "./FeedbackPanel";
import type { Feedback } from "@/lib/results/feedback";

export const dynamic = "force-dynamic";

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireStudent();
  const db = admin();
  const { data: sub } = await db.from("exercise_submissions").select("*, exercises(title, unit_id)").eq("id", id).eq("student_id", s.userId).maybeSingle();
  if (!sub) notFound();
  if (sub.status === "needs_review" || sub.status === "processing") redirect(`/results/${id}/review`);
  if (sub.status === "rejected") redirect("/results");

  const settings = await getSettings();
  const attempts = await getAttempts(s.userId, { exerciseId: sub.exercise_id as string });
  const confirmed = attempts.filter((a) => a.values).sort((a, b) => a.attempt - b.attempt);
  const current = confirmed.find((a) => a.id === id);
  if (!current?.values) notFound();
  const idx = confirmed.findIndex((a) => a.id === id);
  const previous = idx > 0 ? confirmed[idx - 1] : null;
  const flat = flatten(current.values);
  const total = flat.total_score ?? 0;
  const passed = total >= settings.exercise_passing_score;
  const change = previous?.total != null ? Math.round((total - previous.total) * 10) / 10 : null;

  // Personal bests along the way (for markers on the line chart).
  let bestSoFar = -1;
  const points = confirmed.map((a) => {
    const f = flatten(a.values!);
    const isBest = f.total_score != null && f.total_score > bestSoFar;
    if (f.total_score != null) bestSoFar = Math.max(bestSoFar, f.total_score);
    return { attempt: a.attempt, total: f.total_score, best: isBest && a.attempt > 1, ...Object.fromEntries(PARAM_KEYS.map((k) => [`${k}_score`, f[`${k}_score`] as number | null])) };
  });

  const paramScores = (v: ResultValues) => Object.fromEntries(PARAM_KEYS.map((k) => [k, v.technique[k].score]));
  const series = [{ label: t("chart.thisAttempt"), values: paramScores(current.values) }];
  if (previous?.values) series.push({ label: t("chart.previous"), values: paramScores(previous.values) });
  const avg = await classAverage(sub.exercise_id as string);
  if (avg) series.push({ label: t("chart.classAverage"), values: avg.params });

  const feedback = (sub.feedback as Feedback | null) ?? null;
  const unitId = (sub as unknown as { exercises: { unit_id: string } }).exercises.unit_id;

  return (
    <div className="space-y-4">
      <PageTitle title={t("result.title", { n: current.attempt })} subtitle={(sub as unknown as { exercises: { title: string } }).exercises.title} />

      <Card className="space-y-3">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-sm text-muted">{t("result.total")}</p>
            <p className={`text-5xl font-bold ${passed ? "text-success" : "text-primary"}`}>{total}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <Pill tone={passed ? "success" : "warn"}>{passed ? t("result.passed", { n: settings.exercise_passing_score }) : t("result.notYet", { n: settings.exercise_passing_score })}</Pill>
            {change != null ? <Pill tone={change > 0 ? "success" : "neutral"}>{change > 0 ? t("result.up", { n: change }) : change < 0 ? t("result.down", { n: Math.abs(change) }) : t("result.same")}</Pill> : <Pill tone="neutral">{t("result.firstAttempt")}</Pill>}
            {points.find((p) => p.attempt === current.attempt)?.best ? <Pill tone="primary">{t("result.personalBest")}</Pill> : null}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
          <div>
            {t("review.technique")}: <b>{flat.technique_score ?? "-"}</b>
          </div>
          <div>
            {t("review.settings")}: <b>{flat.settings_pass == null ? "-" : flat.settings_pass ? t("review.pass") : t("review.fail")}</b>
          </div>
          <div>
            {t("review.defects")}: <b>{flat.defects_pass == null ? "-" : flat.defects_pass ? t("review.pass") : t("review.fail")}</b>
          </div>
          <div>
            {t("review.bend")}: <b>{flat.bend_pass == null ? "-" : flat.bend_pass ? t("review.pass") : t("review.fail")}</b>
          </div>
        </div>
      </Card>

      <FeedbackPanel submissionId={id} initial={feedback} />

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("result.radar")}</h2>
        <RadarCard series={series} />
        {avg ? <p className="text-xs text-muted">{t("result.overlayNote")}</p> : null}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("result.bars")}</h2>
        <TargetBars values={paramScores(current.values)} passing={settings.exercise_passing_score} />
      </Card>

      {confirmed.length > 1 ? (
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">{t("result.progress")}</h2>
          <ScoreLines points={points} passing={settings.exercise_passing_score} />
          <p className="text-xs text-muted">{t("result.bestNote")}</p>
        </Card>
      ) : null}

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("result.defectHistory")}</h2>
        <ul className="space-y-2">
          {[...confirmed].reverse().map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-2">
              <span className="w-24 text-sm text-muted">{t("results.attemptN", { n: a.attempt })}</span>
              {DEFECT_KEYS.map((d) => {
                const x = a.values!.defects[d];
                return (
                  <Pill key={d} tone={x.flagged == null ? "neutral" : x.flagged ? "danger" : "success"}>
                    {t(`review.defect.${d}`)}: {x.flagged == null ? "-" : x.flagged ? t("review.flagged") : t("review.clear")}
                  </Pill>
                );
              })}
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-2 sm:grid-cols-2">
        <LinkButton href={`/results/upload/${sub.exercise_id}`}>{t("result.another")}</LinkButton>
        {previous ? (
          <LinkButton href={`/results/compare?a=${previous.id}&b=${id}`} variant="secondary">
            {t("result.compare")}
          </LinkButton>
        ) : (
          <LinkButton href={`/learn/${unitId}`} variant="secondary">
            {t("result.backUnit")}
          </LinkButton>
        )}
      </div>
      <Link href="/results" className="block text-center font-semibold text-primary underline">
        {t("result.allResults")}
      </Link>
      {settings.exercise_passing_score ? <Alert tone="info">{t("result.passMarkNote", { n: settings.exercise_passing_score })}</Alert> : null}
    </div>
  );
}
