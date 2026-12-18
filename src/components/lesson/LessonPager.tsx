"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import type { LessonItemData } from "@/lib/course/lessonTypes";
import { Alert, Button, Card, LinkButton, ProgressBar } from "@/components/ui";
import { Markdown } from "@/components/Markdown";
import { DiagramById } from "@/components/diagrams";
import { Callout } from "@/components/lesson/Callout";
import { Infographic } from "@/components/lesson/Infographic";
import { CheckYourself } from "@/components/lesson/CheckYourself";
import { DIAGRAMS } from "@/lib/diagrams/catalog";

export interface LessonItem {
  id: string;
  kind: "section" | "worked_example" | "common_mistakes";
  heading: string;
  body_md: string;
  diagram_ids: string[];
  data: LessonItemData;
}

interface Props {
  /** When set, progress and time are recorded and the finish buttons work. Leave out for a preview. */
  unitId?: string;
  unitTitle: string;
  objectives: string[];
  items: LessonItem[];
  interactiveIds: string[];
  moduleId?: string;
  done?: boolean;
}

type Page = { key: string; node: React.ReactNode; label: string };

/**
 * The lesson, one screen at a time: objectives, each section (key idea, text or table, infographic,
 * diagrams, a check-yourself question), the worked example, common mistakes, and a "Try it" page with
 * the module's interactive diagrams. Reading time is recorded for the research log.
 */
export function LessonPager({ unitId, unitTitle, objectives, items, interactiveIds, moduleId, done = false }: Props) {
  const router = useRouter();
  const [index, setIndex] = useState(0);
  const [marked, setMarked] = useState(done);
  const [busy, setBusy] = useState(false);
  const top = useRef<HTMLDivElement>(null);
  const start = useRef(Date.now());
  const sent = useRef(false);

  // Record the start of the unit and the time spent reading.
  useEffect(() => {
    if (!unitId) return;
    fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "unit_start", unitId }) }).catch(() => {});
    const flush = () => {
      if (sent.current) return;
      const seconds = Math.min(7200, Math.round((Date.now() - start.current) / 1000));
      if (seconds < 3) return;
      sent.current = true;
      fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "theory_time", unitId, seconds }), keepalive: true }).catch(() => {});
    };
    const onHide = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [unitId]);

  const markDone = useCallback(async () => {
    if (!unitId) return;
    setBusy(true);
    await fetch("/api/progress", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "theory_done", unitId }) });
    setBusy(false);
    setMarked(true);
    router.refresh();
  }, [unitId, router]);

  const titles = (id: string) => DIAGRAMS.find((d) => d.id === id)?.title ?? id;

  const pages: Page[] = [];

  pages.push({
    key: "intro",
    label: t("lesson.intro"),
    node: (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold leading-tight">{unitTitle}</h2>
        {objectives.length > 0 ? (
          <Callout tone="concept" label={t("lesson.byTheEnd")}>
            <ul className="list-disc space-y-1 pl-5">
              {objectives.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </Callout>
        ) : null}
        <Card className="space-y-1">
          <p className="font-semibold">{t("lesson.inside")}</p>
          <ul className="list-disc space-y-0.5 pl-5 text-muted">
            <li>{t("lesson.insideSections", { n: items.filter((i) => i.kind === "section").length })}</li>
            <li>{t("lesson.insideExample")}</li>
            <li>{t("lesson.insideTryIt")}</li>
          </ul>
        </Card>
      </div>
    ),
  });

  for (const it of items) {
    if (it.kind === "section") {
      const d = it.data ?? {};
      pages.push({
        key: it.id,
        label: it.heading,
        node: (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold leading-tight">{it.heading}</h2>
            {d.key_idea ? (
              <Callout tone="key" label={t("lesson.keyIdea")}>
                <p className="text-lg font-semibold leading-snug">{d.key_idea}</p>
              </Callout>
            ) : null}
            <Markdown className="lesson-text">{it.body_md}</Markdown>
            {d.infographic ? <Infographic data={d.infographic} /> : null}
            {it.diagram_ids.map((id) => (
              <div key={id} className="rounded-2xl border border-border bg-surface p-3">
                <DiagramById id={id} />
              </div>
            ))}
            {d.check ? <CheckYourself check={d.check} /> : null}
          </div>
        ),
      });
    } else if (it.kind === "worked_example") {
      const d = it.data ?? {};
      pages.push({
        key: it.id,
        label: t("lesson.example"),
        node: (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold leading-tight">{it.heading}</h2>
            <Callout tone="example" label={t("lesson.example")}>
              {d.scenario && d.steps ? (
                <>
                  <p className="text-lg">{d.scenario}</p>
                  <ol className="space-y-3 pt-1">
                    {d.steps.map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-success text-base font-bold text-white">{i + 1}</span>
                        <span className="pt-0.5">{s}</span>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <Markdown className="lesson-text">{it.body_md}</Markdown>
              )}
            </Callout>
            {d.takeaway ? (
              <Callout tone="key" label={t("lesson.takeaway")}>
                <p className="text-lg font-semibold leading-snug">{d.takeaway}</p>
              </Callout>
            ) : null}
          </div>
        ),
      });
    } else {
      const d = it.data ?? {};
      pages.push({
        key: it.id,
        label: t("lesson.mistakes"),
        node: (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold leading-tight">{t("lesson.mistakes")}</h2>
            {d.pairs && d.pairs.length > 0 ? (
              <ul className="space-y-3">
                {d.pairs.map((p, i) => (
                  <li key={i} className="overflow-hidden rounded-2xl border border-border">
                    <div className="border-l-8 border-warn bg-warn-soft p-3">
                      <p className="text-sm font-bold uppercase tracking-wide text-warn">{t("lesson.mistake")}</p>
                      <p>{p.mistake}</p>
                    </div>
                    <div className="border-l-8 border-success bg-success-soft p-3">
                      <p className="text-sm font-bold uppercase tracking-wide text-success">{t("lesson.fix")}</p>
                      <p>{p.fix}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <Callout tone="watch" label={t("lesson.watchOut")}>
                <Markdown className="lesson-text">{it.body_md}</Markdown>
              </Callout>
            )}
          </div>
        ),
      });
    }
  }

  pages.push({
    key: "tryit",
    label: t("interactive.tryIt"),
    node: (
      <div className="space-y-4">
        <h2 className="text-2xl font-bold leading-tight">{t("interactive.tryIt")}</h2>
        {interactiveIds.length > 0 ? (
          <>
            <p className="text-muted">{t("interactive.moduleHint")}</p>
            {interactiveIds.map((id) => (
              <section key={id} className="space-y-2 rounded-2xl border border-border bg-surface p-3" aria-label={titles(id)}>
                <h3 className="text-lg font-bold">{titles(id)}</h3>
                <DiagramById id={id} />
              </section>
            ))}
            {moduleId ? (
              <Link href={`/learn/explore/${moduleId}`} className="block text-center font-semibold text-primary underline">
                {t("interactive.open")}
              </Link>
            ) : null}
          </>
        ) : (
          <p className="text-muted">{t("interactive.none")}</p>
        )}
        {unitId ? (
          <div className="space-y-3 pt-2">
            {marked ? <Alert tone="success">{t("theory.marked")}</Alert> : (
              <Button className="w-full" onClick={markDone} disabled={busy}>
                {t("theory.markDone")}
              </Button>
            )}
            <LinkButton href={`/learn/${unitId}/quiz`} className="w-full">
              {t("theory.toQuiz")}
            </LinkButton>
          </div>
        ) : null}
      </div>
    ),
  });

  const last = pages.length - 1;
  const go = (i: number) => {
    setIndex(Math.max(0, Math.min(last, i)));
    top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const page = pages[index];

  return (
    <div ref={top} className="lesson space-y-4 scroll-mt-20">
      <div>
        <div className="mb-1 flex items-center justify-between text-sm text-muted">
          <span>{t("lesson.pageN", { n: index + 1, total: pages.length })}</span>
          <span className="truncate pl-3">{page.label}</span>
        </div>
        <ProgressBar percent={((index + 1) / pages.length) * 100} label={t("lesson.progress")} />
        <ol className="mt-2 flex items-center justify-center gap-1.5" aria-label={t("lesson.pages")}>
          {pages.map((p, i) => (
            <li key={p.key}>
              <button
                onClick={() => go(i)}
                aria-label={p.label}
                aria-current={i === index ? "step" : undefined}
                className={`h-2.5 rounded-full transition-all ${i === index ? "w-6 bg-primary" : i < index ? "w-2.5 bg-primary/50" : "w-2.5 bg-border"}`}
              />
            </li>
          ))}
        </ol>
      </div>

      <div key={page.key}>{page.node}</div>

      <div className="sticky bottom-20 z-10 flex gap-3 rounded-2xl border border-border bg-surface/95 p-2 backdrop-blur">
        <Button variant="secondary" className="flex-1" onClick={() => go(index - 1)} disabled={index === 0}>
          {t("lesson.back")}
        </Button>
        <Button className="flex-1" onClick={() => go(index + 1)} disabled={index === last}>
          {index === last - 1 ? t("lesson.toTryIt") : t("lesson.next")}
        </Button>
      </div>
    </div>
  );
}
