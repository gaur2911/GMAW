"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import type { SurveyDef } from "@/lib/surveys/definitions";
import { Alert, Button, Card, PageTitle } from "@/components/ui";

export function SurveyForm({ def }: { def: SurveyDef }) {
  const router = useRouter();
  const isSlider = def.key === "nasa_tlx";
  const [answers, setAnswers] = useState<Record<string, number>>(isSlider ? Object.fromEntries(def.items.map((i) => [i.id, 50])) : {});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const answered = def.items.filter((i) => (isSlider ? touched[i.id] : answers[i.id] !== undefined)).length;

  async function submit() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/surveys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ key: def.key, responses: answers }) });
    setBusy(false);
    if (!res.ok) return setError((await res.json()).error ?? t("error.generic"));
    router.replace("/home");
    router.refresh();
  }

  const points = Array.from({ length: Math.floor((def.scale.max - def.scale.min) / def.scale.step) + 1 }, (_, i) => def.scale.min + i * def.scale.step);

  return (
    <div className="space-y-4">
      <PageTitle title={def.title} subtitle={def.intro} />
      {def.items.map((item, idx) => (
        <Card key={item.id} className="space-y-3">
          <p className="font-medium">
            {idx + 1}. {item.text}
          </p>
          {isSlider ? (
            <div>
              <input
                type="range"
                min={def.scale.min}
                max={def.scale.max}
                step={def.scale.step}
                value={answers[item.id]}
                aria-label={item.text}
                className="h-11 w-full accent-[var(--primary)]"
                onChange={(e) => {
                  setAnswers({ ...answers, [item.id]: Number(e.target.value) });
                  setTouched({ ...touched, [item.id]: true });
                }}
              />
              <div className="flex justify-between text-sm text-muted">
                <span>{def.scale.minLabel}</span>
                <span className="font-semibold text-text">{touched[item.id] ? answers[item.id] : t("survey.moveSlider")}</span>
                <span>{def.scale.maxLabel}</span>
              </div>
            </div>
          ) : (
            <div>
              <div role="radiogroup" aria-label={item.text} className="grid gap-2" style={{ gridTemplateColumns: `repeat(${points.length}, minmax(0, 1fr))` }}>
                {points.map((p) => (
                  <button
                    key={p}
                    role="radio"
                    aria-checked={answers[item.id] === p}
                    onClick={() => setAnswers({ ...answers, [item.id]: p })}
                    className={`min-h-12 rounded-xl border-2 text-lg font-bold ${answers[item.id] === p ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:bg-surface-2"}`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <div className="mt-1 flex justify-between text-sm text-muted">
                <span>{def.scale.minLabel}</span>
                <span>{def.scale.maxLabel}</span>
              </div>
            </div>
          )}
        </Card>
      ))}
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Button className="w-full" disabled={busy || answered < def.items.length} onClick={submit}>
        {busy ? t("common.pleaseWait") : t("survey.submit", { n: answered, total: def.items.length })}
      </Button>
    </div>
  );
}
