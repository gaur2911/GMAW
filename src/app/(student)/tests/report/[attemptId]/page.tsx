import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { buildMisconceptionReport } from "@/lib/quiz/report";
import { Alert, Card, LinkButton, PageTitle } from "@/components/ui";

export const dynamic = "force-dynamic";

/** Misconception report after the post-test or retention quiz. The pre-test report is withheld so it cannot colour the post-test. */
export default async function ReportPage({ params }: { params: Promise<{ attemptId: string }> }) {
  const { attemptId } = await params;
  const s = await requireStudent();
  const { data: attempt } = await admin().from("quiz_attempts").select("*").eq("id", attemptId).eq("student_id", s.userId).eq("status", "finished").maybeSingle();
  if (!attempt || attempt.kind === "pre") notFound();
  const report = await buildMisconceptionReport(attemptId);

  return (
    <div className="space-y-4">
      <PageTitle title={t("report.title")} subtitle={t("report.subtitle", { n: Math.round(Number(attempt.score_percent)) })} />
      {report.misconceptions.length === 0 ? <Alert tone="success">{t("report.none")}</Alert> : null}
      {report.misconceptions.map((m, i) => (
        <Card key={i} className="space-y-2 border-warn">
          <h2 className="text-lg font-semibold">{t("report.topic", { topic: m.topic.replace(/-/g, " ") })}</h2>
          <p>
            <span className="font-semibold">{t("report.youMayThink")}</span> {m.note}
          </p>
          <p>
            <span className="font-semibold">{t("report.idea")}</span> {m.explanation}
          </p>
        </Card>
      ))}
      {report.review.length > 0 ? (
        <Card className="space-y-2">
          <h2 className="text-lg font-semibold">{t("report.review")}</h2>
          <ul className="space-y-3">
            {report.review.map((r, i) => (
              <li key={i} className="border-b border-border pb-2">
                <p className="font-medium">{r.stem}</p>
                <p className={r.correct ? "text-success" : "text-danger"}>{r.correct ? t("quiz.correct") : t("quiz.incorrect")}</p>
                <p className="text-sm text-muted">{r.explanation}</p>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}
      <LinkButton href="/home">{t("common.backHome")}</LinkButton>
    </div>
  );
}
