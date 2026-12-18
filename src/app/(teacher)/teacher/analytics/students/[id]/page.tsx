import Link from "next/link";
import { notFound } from "next/navigation";
import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { getCourse } from "@/lib/progress";
import { getSettings } from "@/lib/settings";
import { loadStudentDetail } from "@/lib/analytics";
import { BADGE_BY_KEY } from "@/lib/gamification/config";
import { PARAM_KEYS, flatten } from "@/lib/results/types";
import { Card, PageTitle, Pill } from "@/components/ui";
import { ScoreLines } from "@/components/charts/LazyCharts";

export const dynamic = "force-dynamic";

export default async function StudentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: student } = await admin().from("students").select("*").eq("id", id).maybeSingle();
  if (!student) notFound();
  const [d, course, settings] = await Promise.all([loadStudentDetail(id), getCourse(id), getSettings()]);

  const byExercise = new Map<string, typeof d.submissions>();
  for (const s of d.submissions) byExercise.set(s.exerciseId, [...(byExercise.get(s.exerciseId) ?? []), s]);

  return (
    <div className="space-y-5">
      <PageTitle title={student.full_name as string} subtitle={`${student.research_id} · ${student.roll_number}${student.batch ? ` · ${student.batch}` : ""}`} action={<Link href="/teacher/analytics" className="font-semibold text-primary underline">{t("common.back")}</Link>} />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <p className="text-sm text-muted">{t("analytics.col.points")}</p>
          <p className="text-2xl font-bold">{d.points}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("analytics.badgesEarned")}</p>
          <p className="text-2xl font-bold">{d.badges.length}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("analytics.tutorQuestions")}</p>
          <p className="text-2xl font-bold">{d.tutor.questions}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("analytics.col.results")}</p>
          <p className="text-2xl font-bold">{d.submissions.filter((s) => s.values).length}</p>
        </Card>
      </div>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.progress")}</h2>
        {!course ? <p className="text-muted">{t("analytics.noCourse")}</p> : null}
        <ul className="space-y-1">
          {(course?.allUnits ?? []).map((u) => (
            <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-1">
              <span>{u.title}</span>
              <span className="flex gap-2">
                <Pill tone={u.theory_done ? "success" : "neutral"}>{t("analytics.theory")}</Pill>
                <Pill tone={u.quiz_mastered ? "success" : "neutral"}>{t("analytics.quiz")}{u.best_quiz_score != null ? ` ${Math.round(u.best_quiz_score)}` : ""}</Pill>
                <Pill tone={u.exercise_done ? "success" : "neutral"}>{t("analytics.exercise")}</Pill>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-2 overflow-x-auto">
        <h2 className="text-lg font-semibold">{t("analytics.quizHistory")}</h2>
        {d.attempts.length === 0 ? <p className="text-muted">{t("analytics.none")}</p> : null}
        <table className="w-full text-left text-sm">
          <tbody>
            {d.attempts.map((a) => (
              <tr key={a.id as string} className="border-b border-border">
                <td className="py-1 capitalize">{a.kind as string}</td>
                <td className="py-1">{new Date(a.started_at as string).toLocaleString("en-IN")}</td>
                <td className="py-1">{a.status === "finished" ? `${Math.round(Number(a.score_percent))}% (${a.correct_count}/${a.total_count})` : t("analytics.unfinished")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {[...byExercise.entries()].map(([exId, subs]) => {
        const confirmed = subs.filter((s) => s.values).sort((a, b) => a.attempt - b.attempt);
        let best = -1;
        const points = confirmed.map((s) => {
          const f = flatten(s.values!);
          const isBest = f.total_score != null && f.total_score > best;
          if (f.total_score != null) best = Math.max(best, f.total_score);
          return { attempt: s.attempt, total: f.total_score, best: isBest && s.attempt > 1, ...Object.fromEntries(PARAM_KEYS.map((k) => [`${k}_score`, f[`${k}_score`] as number | null])) };
        });
        return (
          <Card key={exId} className="space-y-3">
            <h2 className="text-lg font-semibold">{subs[0].exerciseTitle}</h2>
            {confirmed.length > 1 ? <ScoreLines points={points} passing={settings.exercise_passing_score} /> : null}
            <ul className="space-y-3">
              {subs.map((s) => {
                const f = s.values ? flatten(s.values) : null;
                return (
                  <li key={s.id} className="space-y-2 border-t border-border pt-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <b>{t("results.attemptN", { n: s.attempt })}</b>
                      <span className="text-sm text-muted">{new Date(s.createdAt).toLocaleString("en-IN")}</span>
                      <Pill tone={s.status === "confirmed" || s.status === "manual" ? "success" : s.status === "rejected" ? "warn" : "neutral"}>{s.status}</Pill>
                      {s.corrected > 0 ? <Pill tone="info">{t("analytics.corrected", { n: s.corrected })}</Pill> : null}
                    </div>
                    {f ? (
                      <p className="text-sm">
                        {t("result.total")}: <b>{f.total_score ?? "-"}</b> · {PARAM_KEYS.map((k) => `${k.replace("_", " ")} ${f[`${k}_score`] ?? "-"}`).join(" · ")}
                      </p>
                    ) : null}
                    {s.imageUrls.length > 0 ? (
                      <ul className="flex gap-2 overflow-x-auto">
                        {s.imageUrls.map((u, i) => (
                          <li key={u} className="shrink-0">
                            <a href={u} target="_blank" rel="noreferrer">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img src={u} alt={t("upload.imageAlt", { n: i + 1 })} className="h-28 w-auto rounded-lg border border-border" />
                            </a>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          </Card>
        );
      })}

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.badges")}</h2>
        <div className="flex flex-wrap gap-2">
          {d.badges.length === 0 ? <p className="text-muted">{t("analytics.none")}</p> : null}
          {d.badges.map((b) => (
            <Pill key={b.badge_key as string} tone="success">
              {BADGE_BY_KEY.get(b.badge_key as string)?.name ?? (b.badge_key as string)}
            </Pill>
          ))}
        </div>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.tutorUsage")}</h2>
        <p>{t("analytics.tutorUsageLine", { q: d.tutor.questions, u: d.tutor.unanswered, g: d.tutor.ungrounded })}</p>
        <p className="text-sm text-muted">{Object.entries(d.tutor.bloom).map(([k, v]) => `${k}: ${v}`).join(" · ") || t("analytics.none")}</p>
        <ul className="list-disc space-y-1 pl-5">
          {d.tutor.recent.map((m, i) => (
            <li key={i}>{m.text}</li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
