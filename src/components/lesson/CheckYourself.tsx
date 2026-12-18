"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import type { CheckQuestion } from "@/lib/course/lessonTypes";
import { Button } from "@/components/ui";

/**
 * A short, low-stakes question at the end of a lesson section (recalling an answer helps memory more
 * than re-reading). It is not marked or stored: the graded quizzes are separate.
 */
export function CheckYourself({ check }: { check: CheckQuestion }) {
  const [picked, setPicked] = useState<string | null>(null);
  const right = picked === check.correct_id;
  return (
    <section className="space-y-3 rounded-2xl border-2 border-dashed border-primary p-4" aria-label={t("lesson.check")}>
      <p className="text-sm font-bold uppercase tracking-wide text-primary">{t("lesson.check")}</p>
      <p className="text-lg font-semibold leading-snug">{check.question}</p>
      <div role="radiogroup" aria-label={check.question} className="space-y-2">
        {check.options.map((o) => {
          let tone = "border-border bg-surface hover:bg-surface-2";
          if (picked) tone = o.id === check.correct_id ? "border-success bg-success-soft" : o.id === picked ? "border-danger bg-danger-soft" : "border-border bg-surface opacity-70";
          return (
            <button
              key={o.id}
              role="radio"
              aria-checked={picked === o.id}
              disabled={!!picked}
              onClick={() => setPicked(o.id)}
              className={`flex min-h-14 w-full items-center rounded-xl border-2 px-4 py-3 text-left ${tone}`}
            >
              {o.text}
            </button>
          );
        })}
      </div>
      {picked ? (
        <div role="status" className={`rounded-xl p-3 ${right ? "bg-success-soft" : "bg-danger-soft"}`}>
          <p className="font-bold">{right ? t("quiz.correct") : t("lesson.notQuite")}</p>
          <p>{check.explanation}</p>
          <Button variant="secondary" className="mt-2" onClick={() => setPicked(null)}>
            {t("lesson.tryAgain")}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
