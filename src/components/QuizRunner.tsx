"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { Alert, Button, Card, LinkButton, ProgressBar, Spinner } from "@/components/ui";
import { Markdown } from "@/components/Markdown";

interface Question {
  id: string;
  type: "single" | "multiple";
  stem: string;
  options: { id: string; text: string }[];
  isFourTier: boolean;
  reasonOptions: { id: string; text: string }[] | null;
}

interface Feedback {
  correct: boolean;
  correctIds: string[];
  explanation: string;
}

interface Summary {
  scorePercent: number;
  correctCount: number;
  total: number;
  kind: string;
  mastered?: boolean;
  masteryThreshold?: number;
  newBadges: string[];
  nGain?: number | null;
}

type Step = "answer" | "confidence" | "reason" | "reasonConfidence";

export interface QuizRunnerProps {
  start: { kind: "unit" | "practice" | "weakness" | "pre" | "post" | "retention"; unitId?: string | null; topic?: string | null };
  backHref: string;
  backLabel: string;
  /** Link shown after a finished test, for example the report page. */
  reportHref?: (attemptId: string) => string | null;
}

/** Runs one quiz or test: question by question, with four-tier steps where an item needs them. */
export function QuizRunner({ start, backHref, backLabel, reportHref }: QuizRunnerProps) {
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [feedbackMode, setFeedbackMode] = useState(true);
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<Step>("answer");
  const [selected, setSelected] = useState<string[]>([]);
  const [confidence, setConfidence] = useState<number | null>(null);
  const [reasonId, setReasonId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const shownAt = useRef<number>(Date.now());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/quiz/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(start) });
      const json = await res.json();
      if (cancelled) return;
      setLoading(false);
      if (!res.ok) return setError(json.error ?? t("error.generic"));
      setAttemptId(json.attemptId);
      setQuestions(json.questions);
      setFeedbackMode(json.feedbackMode);
      shownAt.current = Date.now();
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = questions[index];

  function toggle(id: string) {
    if (feedback) return;
    if (q.type === "single") setSelected([id]);
    else setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  }

  async function submitAnswer(finalConfidence: number | null, reason: string | null, reasonConf: number | null) {
    if (!attemptId || !q) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/quiz/answer", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        attemptId,
        questionId: q.id,
        selected,
        confidence: finalConfidence,
        reasonId: reason,
        reasonConfidence: reasonConf,
        timeMs: Date.now() - shownAt.current,
      }),
    });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) return setError(json.error ?? t("error.generic"));
    if (feedbackMode) setFeedback({ correct: json.correct, correctIds: json.correctIds ?? [], explanation: json.explanation ?? "" });
    else await next();
  }

  async function next() {
    setFeedback(null);
    setSelected([]);
    setConfidence(null);
    setReasonId(null);
    setStep("answer");
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      shownAt.current = Date.now();
      return;
    }
    setBusy(true);
    const res = await fetch("/api/quiz/finish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ attemptId }) });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) return setError(json.error ?? t("error.generic"));
    setSummary(json);
  }

  if (loading) return <Spinner label={t("common.loading")} />;
  if (error && !q && !summary) {
    return (
      <div className="space-y-3">
        <Alert tone="danger">{error}</Alert>
        <LinkButton href={backHref} variant="secondary">
          {backLabel}
        </LinkButton>
      </div>
    );
  }

  if (summary) {
    const isTest = ["pre", "post", "retention"].includes(summary.kind);
    return (
      <Card className="space-y-4 text-center">
        <h2 className="text-2xl font-bold">{t("quiz.finished")}</h2>
        <p className="text-5xl font-bold text-primary">{Math.round(summary.scorePercent)}%</p>
        <p className="text-muted">{t("quiz.score", { n: summary.correctCount, total: summary.total })}</p>
        {summary.mastered === true ? <Alert tone="success">{t("quiz.mastered", { n: summary.masteryThreshold ?? 70 })}</Alert> : null}
        {summary.mastered === false ? <Alert tone="info">{t("quiz.notYet", { n: summary.masteryThreshold ?? 70 })}</Alert> : null}
        {isTest ? <Alert tone="info">{t("quiz.testSaved")}</Alert> : null}
        {summary.nGain != null ? <p className="text-muted">{t("quiz.gain", { n: summary.nGain.toFixed(2) })}</p> : null}
        {summary.newBadges.length > 0 ? <Alert tone="success">{t("quiz.newBadges", { n: summary.newBadges.length })}</Alert> : null}
        <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          {!isTest ? (
            <Button variant="secondary" onClick={() => window.location.reload()}>
              {t("quiz.retry")}
            </Button>
          ) : null}
          {attemptId && reportHref && reportHref(attemptId) ? (
            <LinkButton href={reportHref(attemptId)!} variant="secondary">
              {t("quiz.report")}
            </LinkButton>
          ) : null}
          <LinkButton href={backHref}>{backLabel}</LinkButton>
        </div>
      </Card>
    );
  }

  if (!q) return null;
  const fourTier = q.isFourTier && !feedbackMode;
  const confidenceLabels = [1, 2, 3, 4, 5];

  const ConfidencePicker = ({ onPick, value }: { onPick: (n: number) => void; value: number | null }) => (
    <div className="space-y-2">
      <div className="grid grid-cols-5 gap-2">
        {confidenceLabels.map((n) => (
          <button
            key={n}
            onClick={() => onPick(n)}
            aria-pressed={value === n}
            className={`min-h-14 rounded-xl border text-lg font-bold ${value === n ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:bg-surface-2"}`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="flex justify-between text-sm text-muted">
        <span>{t("quiz.conf.low")}</span>
        <span>{t("quiz.conf.high")}</span>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-1 flex justify-between text-sm text-muted">
          <span>{t("quiz.questionN", { n: index + 1, total: questions.length })}</span>
        </div>
        <ProgressBar percent={(index / questions.length) * 100} label={t("quiz.progress")} />
      </div>

      <Card className="space-y-4">
        {step === "answer" || feedback ? (
          <>
            <h2 className="text-xl font-semibold leading-snug">{q.stem}</h2>
            {q.type === "multiple" ? <p className="text-sm text-muted">{t("quiz.chooseAll")}</p> : null}
            <div role={q.type === "single" ? "radiogroup" : "group"} aria-label={q.stem} className="space-y-2">
              {q.options.map((o) => {
                const isSel = selected.includes(o.id);
                const isRight = feedback?.correctIds.includes(o.id);
                let tone = isSel ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-surface-2";
                if (feedback) tone = isRight ? "border-success bg-success-soft" : isSel ? "border-danger bg-danger-soft" : "border-border bg-surface opacity-70";
                return (
                  <button
                    key={o.id}
                    role={q.type === "single" ? "radio" : "checkbox"}
                    aria-checked={isSel}
                    disabled={!!feedback}
                    onClick={() => toggle(o.id)}
                    className={`flex min-h-14 w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-base ${tone}`}
                  >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center border-2 ${q.type === "single" ? "rounded-full" : "rounded-md"} ${isSel ? "border-primary bg-primary" : "border-border"}`} aria-hidden="true" />
                    <span>{o.text}</span>
                    {feedback && isRight ? <span className="ml-auto text-sm font-semibold text-success">{t("quiz.right")}</span> : null}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}

        {!feedback && step === "confidence" ? (
          <>
            <h2 className="text-lg font-semibold">{t("quiz.howSureAnswer")}</h2>
            <ConfidencePicker
              value={confidence}
              onPick={(n) => {
                setConfidence(n);
                setStep("reason");
              }}
            />
          </>
        ) : null}

        {!feedback && step === "reason" && q.reasonOptions ? (
          <>
            <h2 className="text-lg font-semibold">{t("quiz.whyAnswer")}</h2>
            <div role="radiogroup" className="space-y-2">
              {q.reasonOptions.map((o) => (
                <button
                  key={o.id}
                  role="radio"
                  aria-checked={reasonId === o.id}
                  onClick={() => {
                    setReasonId(o.id);
                    setStep("reasonConfidence");
                  }}
                  className={`flex min-h-14 w-full items-center rounded-xl border-2 px-4 py-3 text-left ${reasonId === o.id ? "border-primary bg-primary-soft" : "border-border bg-surface hover:bg-surface-2"}`}
                >
                  {o.text}
                </button>
              ))}
            </div>
          </>
        ) : null}

        {!feedback && step === "reasonConfidence" ? (
          <>
            <h2 className="text-lg font-semibold">{t("quiz.howSureReason")}</h2>
            <ConfidencePicker value={null} onPick={(n) => submitAnswer(confidence, reasonId, n)} />
          </>
        ) : null}

        {feedback ? (
          <div className="space-y-2">
            <Alert tone={feedback.correct ? "success" : "danger"}>{feedback.correct ? t("quiz.correct") : t("quiz.incorrect")}</Alert>
            <div className="rounded-xl bg-surface-2 p-3">
              <p className="mb-1 font-semibold">{t("quiz.explanation")}</p>
              <Markdown>{feedback.explanation}</Markdown>
            </div>
          </div>
        ) : null}

        {error ? <Alert tone="danger">{error}</Alert> : null}

        {step === "answer" && !feedback ? (
          <Button
            className="w-full"
            disabled={busy || selected.length === 0}
            onClick={() => (fourTier ? setStep("confidence") : submitAnswer(null, null, null))}
          >
            {busy ? t("common.pleaseWait") : fourTier ? t("quiz.continue") : t("quiz.check")}
          </Button>
        ) : null}
        {feedback ? (
          <Button className="w-full" disabled={busy} onClick={next}>
            {index + 1 < questions.length ? t("quiz.next") : t("quiz.finish")}
          </Button>
        ) : null}
      </Card>
      <p className="text-center text-sm">
        <Link href={backHref} className="underline">
          {t("quiz.leave")}
        </Link>
      </p>
    </div>
  );
}
