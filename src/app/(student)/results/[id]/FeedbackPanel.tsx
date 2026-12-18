"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import type { Feedback } from "@/lib/results/feedback";
import { Alert, Card, LinkButton, Spinner } from "@/components/ui";

/** AI feedback for a saved result. Created on first view (it takes a few seconds), then kept. */
export function FeedbackPanel({ submissionId, initial }: { submissionId: string; initial: Feedback | null }) {
  const [fb, setFb] = useState<Feedback | null>(initial);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (fb) return;
    let cancelled = false;
    fetch(`/api/submissions/${submissionId}/feedback`, { method: "POST" })
      .then(async (r) => {
        const j = await r.json();
        if (cancelled) return;
        if (r.ok) setFb(j.feedback);
        else setError(true);
      })
      .catch(() => !cancelled && setError(true));
    return () => {
      cancelled = true;
    };
  }, [fb, submissionId]);

  if (error) return <Alert tone="warn">{t("feedback.error")}</Alert>;
  if (!fb)
    return (
      <Card>
        <Spinner label={t("feedback.writing")} />
      </Card>
    );

  const rows: [string, string][] = [
    [t("feedback.wentWell"), fb.went_well],
    [t("feedback.weakness"), fb.biggest_weakness],
    [t("feedback.cause"), fb.likely_cause],
    [t("feedback.action"), fb.corrective_action],
    [t("feedback.next"), fb.practise_next],
  ];
  return (
    <Card className="space-y-3 border-primary">
      <h2 className="text-lg font-bold">{t("feedback.title")}</h2>
      <dl className="space-y-3">
        {rows.map(([label, text]) => (
          <div key={label}>
            <dt className="text-sm font-semibold uppercase tracking-wide text-primary">{label}</dt>
            <dd>{text}</dd>
          </div>
        ))}
      </dl>
      <div className="rounded-xl bg-primary-soft p-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t("feedback.goal")}</p>
        <p>{fb.next_goal}</p>
      </div>
      <LinkButton href={fb.weakness_topic ? `/practice?topic=${encodeURIComponent(fb.weakness_topic)}` : "/practice"} variant="secondary" className="w-full">
        {t("feedback.miniQuiz")}
      </LinkButton>
    </Card>
  );
}
