"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import type { Settings } from "@/lib/settings";
import { Alert, Button, Card, Field, inputClass } from "@/components/ui";

const SURVEYS = [
  { key: "sus", label: "settings.survey.sus" },
  { key: "nasa_tlx", label: "settings.survey.nasa" },
  { key: "imi", label: "settings.survey.imi" },
  { key: "needs", label: "settings.survey.needs" },
] as const;

export function SettingsForm({ initial }: { initial: Settings }) {
  const [s, setS] = useState<Settings>(initial);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const num = (key: keyof Settings, label: string, hint?: string, step = 1) => (
    <Field label={t(label)} hint={hint ? t(hint) : undefined} htmlFor={`set-${key}`}>
      <input
        id={`set-${key}`}
        type="number"
        step={step}
        className={inputClass}
        value={s[key] as number}
        onChange={(e) => setS({ ...s, [key]: Number(e.target.value) })}
      />
    </Field>
  );

  async function save() {
    setBusy(true);
    setError(null);
    setSaved(false);
    const res = await fetch("/api/teacher/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(s) });
    setBusy(false);
    if (!res.ok) return setError((await res.json()).error ?? t("error.generic"));
    setS(await res.json());
    setSaved(true);
  }

  return (
    <div className="space-y-5">
      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">{t("settings.learning")}</h2>
        {num("mastery_threshold", "settings.mastery", "settings.masteryHint")}
        {num("exercise_passing_score", "settings.passing", "settings.passingHint")}
        {num("retention_quiz_days", "settings.retention", "settings.retentionHint")}
        {num("extraction_confidence_threshold", "settings.confidence", "settings.confidenceHint", 0.05)}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">{t("settings.engagement")}</h2>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={s.leaderboard_enabled} onChange={(e) => setS({ ...s, leaderboard_enabled: e.target.checked })} />
          <span>
            <span className="font-medium">{t("settings.leaderboard")}</span>
            <span className="block text-sm text-muted">{t("settings.leaderboardHint")}</span>
          </span>
        </label>
        <label className="flex items-start gap-3">
          <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={s.class_overlay_enabled} onChange={(e) => setS({ ...s, class_overlay_enabled: e.target.checked })} />
          <span>
            <span className="font-medium">{t("settings.overlay")}</span>
            <span className="block text-sm text-muted">{t("settings.overlayHint")}</span>
          </span>
        </label>
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">{t("settings.limits")}</h2>
        {num("daily_token_budget", "settings.tokenBudget", "settings.tokenBudgetHint")}
        {num("tutor_rate_limit_per_min", "settings.tutorRate")}
        {num("upload_rate_limit_per_hour", "settings.uploadRate")}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-lg font-semibold">{t("settings.surveys")}</h2>
        <p className="text-sm text-muted">{t("settings.surveysHint")}</p>
        {SURVEYS.map((sv) => {
          const entry = s.survey_schedule[sv.key] ?? { enabled: false };
          const update = (patch: Partial<typeof entry>) => setS({ ...s, survey_schedule: { ...s.survey_schedule, [sv.key]: { ...entry, ...patch } } });
          return (
            <div key={sv.key} className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
              <label className="flex min-w-48 flex-1 items-center gap-3">
                <input type="checkbox" className="h-6 w-6" checked={entry.enabled} onChange={(e) => update({ enabled: e.target.checked })} />
                <span className="font-medium">{t(sv.label)}</span>
              </label>
              <label className="flex items-center gap-2 text-sm">
                <span>{t("settings.availableFrom")}</span>
                <input type="date" className={`${inputClass} w-auto`} value={entry.available_from ?? ""} onChange={(e) => update({ available_from: e.target.value || null })} />
              </label>
            </div>
          );
        })}
      </Card>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {saved ? <Alert tone="success">{t("settings.saved")}</Alert> : null}
      <Button onClick={save} disabled={busy}>
        {busy ? t("common.pleaseWait") : t("common.save")}
      </Button>
    </div>
  );
}
