"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { t } from "@/lib/i18n";
import { Alert, Button, Card, LinkButton } from "@/components/ui";
import { Callout } from "@/components/lesson/Callout";
import { AnalysisScreenExplorer } from "@/components/diagrams/interactive";

interface Props {
  exercise: {
    id: string;
    objective: string;
    setup: Record<string, string>;
    targets: { parameter: string; target: string }[];
    machineSteps: string[];
    analysisChecklist: string[];
  };
  passingScore: number;
  attempts: number;
  /** Sample display only: skip the safety checklist and send nothing to the server. */
  preview?: boolean;
}

// Drawn from the machine's standard operating procedure (SOP).
const CHECKLIST = ["check.torch", "check.light", "check.workpiece", "check.position", "check.noMove", "check.save"] as const;

const SETUP_LABELS: Record<string, string> = {
  joint: "exercise.joint",
  position: "exercise.position",
  material: "exercise.material",
  thickness: "exercise.thickness",
  filler: "exercise.filler",
  gas: "exercise.gas",
  difficulty_level: "exercise.level",
  number_of_passes: "exercise.passes",
};

export function ExerciseFlow({ exercise, passingScore, attempts, preview = false }: Props) {
  const [ticked, setTicked] = useState<Record<string, boolean>>({});
  const [confirmed, setConfirmed] = useState(preview);
  const [busy, setBusy] = useState(false);
  const [badgeNote, setBadgeNote] = useState(false);
  const allTicked = CHECKLIST.every((k) => ticked[k]);

  // "At the machine" mode: larger, higher-contrast text, and the phone screen is kept awake.
  const [machine, setMachine] = useState(false);
  const lock = useRef<{ release: () => Promise<void> } | null>(null);
  useEffect(() => {
    let cancelled = false;
    async function acquire() {
      try {
        const nav = navigator as Navigator & { wakeLock?: { request: (type: "screen") => Promise<{ release: () => Promise<void> }> } };
        if (machine && nav.wakeLock) {
          const l = await nav.wakeLock.request("screen");
          if (cancelled) await l.release();
          else lock.current = l;
        }
      } catch {
        /* the phone refused (for example low battery): the mode still works without it */
      }
    }
    void acquire();
    // The lock is dropped when the tab is hidden, so take it again when the student returns.
    const back = () => document.visibilityState === "visible" && machine && void acquire();
    document.addEventListener("visibilitychange", back);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", back);
      void lock.current?.release().catch(() => {});
      lock.current = null;
    };
  }, [machine]);

  async function confirm() {
    setBusy(true);
    const res = await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "checklist", exerciseId: exercise.id }) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.ok) {
      setConfirmed(true);
      if ((json.newBadges ?? []).length > 0) setBadgeNote(true);
    }
  }

  if (!confirmed) {
    return (
      <Card className="space-y-4">
        <h2 className="text-lg font-bold">{t("exercise.checklistTitle")}</h2>
        <p className="text-muted">{t("exercise.checklistIntro")}</p>
        <ul className="space-y-2">
          {CHECKLIST.map((k) => (
            <li key={k}>
              <label className="flex min-h-14 items-start gap-3 rounded-xl border border-border bg-surface p-3">
                <input type="checkbox" className="mt-0.5 h-6 w-6 shrink-0" checked={!!ticked[k]} onChange={(e) => setTicked({ ...ticked, [k]: e.target.checked })} />
                <span>{t(k)}</span>
              </label>
            </li>
          ))}
        </ul>
        <Button className="w-full" disabled={!allTicked || busy} onClick={confirm}>
          {busy ? t("common.pleaseWait") : t("exercise.checklistContinue")}
        </Button>
      </Card>
    );
  }

  return (
    <div className={`space-y-4 ${machine ? "machine-mode" : ""}`}>
      {badgeNote ? <Alert tone="success">{t("exercise.badge")}</Alert> : null}

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-3">
        <div>
          <p className="font-semibold">{t("exercise.machineMode")}</p>
          <p className="text-sm text-muted">{t("exercise.machineModeHint")}</p>
        </div>
        <button
          role="switch"
          aria-checked={machine}
          aria-label={t("exercise.machineMode")}
          onClick={() => setMachine(!machine)}
          className={`relative h-9 w-16 shrink-0 rounded-full border-2 ${machine ? "border-primary bg-primary" : "border-border bg-surface-2"}`}
        >
          <span className={`absolute top-0.5 h-7 w-7 rounded-full bg-white shadow transition-all ${machine ? "left-8" : "left-0.5"}`} />
        </button>
      </div>

      <Callout tone="concept" label={t("exercise.goal")}>
        <p className="text-lg">{exercise.objective}</p>
      </Callout>

      <Card className="space-y-2">
        <h2 className="text-lg font-bold">{t("exercise.setup")}</h2>
        <dl className="grid gap-x-4 gap-y-1 sm:grid-cols-2">
          {Object.entries(exercise.setup).map(([k, v]) => (
            <div key={k} className="border-b border-border py-1">
              <dt className="text-sm text-muted">{SETUP_LABELS[k] ? t(SETUP_LABELS[k]) : k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {exercise.targets.length > 0 ? (
        <Card className="space-y-3">
          <h2 className="text-lg font-bold">{t("exercise.targets")}</h2>
          <ul className="space-y-3">
            {exercise.targets.map((tg) => (
              <li key={tg.parameter}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="font-semibold">{tg.parameter}</span>
                  <span className="text-right">{tg.target}</span>
                </div>
                {/* A picture of "aim for the middle zone". The exact range is in the text and on the machine. */}
                <div aria-hidden="true" className="mt-1 grid h-3 grid-cols-[1fr_2fr_1fr] overflow-hidden rounded-full">
                  <span className="bg-info-soft" />
                  <span className="bg-success" />
                  <span className="bg-danger-soft" />
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted">{t("exercise.targetsNote")}</p>
        </Card>
      ) : null}

      {exercise.machineSteps.length > 0 ? (
        <Callout tone="action" label={t("exercise.steps")}>
          <ol className="space-y-3">
            {exercise.machineSteps.map((st, i) => (
              <li key={st} className="flex gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-fg">{i + 1}</span>
                <span className="pt-0.5">{st}</span>
              </li>
            ))}
          </ol>
        </Callout>
      ) : null}

      {exercise.analysisChecklist.length > 0 ? (
        <Callout tone="concept" label={t("exercise.afterwards")}>
          <ul className="list-disc space-y-1 pl-5">
            {exercise.analysisChecklist.map((st) => (
              <li key={st}>{st}</li>
            ))}
          </ul>
          <p className="text-sm text-muted">{t("exercise.passMark", { n: passingScore })}</p>
        </Callout>
      ) : null}

      <details className="rounded-2xl border border-border bg-surface p-3">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">{t("exercise.readScreen")}</summary>
        <div className="pt-2">
          <AnalysisScreenExplorer />
        </div>
      </details>

      <Card className="space-y-3 border-primary">
        <h2 className="text-lg font-bold">{t("exercise.uploadTitle")}</h2>
        <p className="text-muted">{t("exercise.uploadText")}</p>
        <LinkButton href={`/results/upload/${exercise.id}`} className="w-full">
          {t("exercise.upload")}
        </LinkButton>
        {attempts > 0 ? (
          <Link href={`/results?exercise=${exercise.id}`} className="block text-center font-semibold text-primary underline">
            {t("exercise.seeAttempts", { n: attempts })}
          </Link>
        ) : null}
      </Card>
    </div>
  );
}
