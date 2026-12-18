import type { Infographic as InfographicData } from "@/lib/course/lessonTypes";
import { t } from "@/lib/i18n";

/**
 * Draws a structured infographic from the course data (built from CSS, no images, so it follows the
 * light and dark themes and stays sharp on any phone).
 */
const ACCENTS = ["border-info", "border-success", "border-warn", "border-primary"];

function Arrow() {
  return <span aria-hidden="true" className="mx-auto block h-0 w-0 border-x-[8px] border-t-[10px] border-x-transparent border-t-primary" />;
}

export function Infographic({ data }: { data: InfographicData }) {
  const { kind, title, items } = data;
  return (
    <figure className="rounded-2xl border border-border bg-surface p-4" aria-label={title}>
      <figcaption className="mb-3 text-base font-bold">{title}</figcaption>

      {kind === "steps" ? (
        <ol className="space-y-0">
          {items.map((it, i) => (
            <li key={i} className="relative flex gap-3 pb-4 last:pb-0">
              {i < items.length - 1 ? <span aria-hidden="true" className="absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-1 rounded bg-border" /> : null}
              <span className="z-[1] flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-base font-bold text-primary-fg">{i + 1}</span>
              <div>
                <p className="font-semibold">{it.label}</p>
                {it.detail ? <p className="text-muted">{it.detail}</p> : null}
              </div>
            </li>
          ))}
        </ol>
      ) : null}

      {kind === "comparison" ? (
        <div className={`grid gap-3 ${items.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2"}`}>
          {items.map((it, i) => (
            <div key={i} className={`rounded-xl border border-border border-t-8 bg-surface-2 p-3 ${ACCENTS[i % ACCENTS.length]}`}>
              <p className="font-bold">{it.label}</p>
              <p className="mt-1 text-[0.95rem]">{it.detail}</p>
            </div>
          ))}
        </div>
      ) : null}

      {kind === "key_facts" ? (
        <div className="grid grid-cols-2 gap-3">
          {items.map((it, i) => (
            <div key={i} className="rounded-xl bg-info-soft p-3">
              <p className="text-base font-bold leading-snug text-info">{it.label}</p>
              <p className="mt-1 text-sm">{it.detail}</p>
            </div>
          ))}
        </div>
      ) : null}

      {kind === "cause_effect" ? (
        <ol className="flex flex-col items-stretch gap-1">
          {items.map((it, i) => (
            <li key={i} className="flex flex-col gap-1">
              <div className={`rounded-xl border-l-8 bg-surface-2 p-3 ${i === items.length - 1 ? "border-success" : "border-primary"}`}>
                <p className="font-semibold">{it.label}</p>
                {it.detail ? <p className="text-sm text-muted">{it.detail}</p> : null}
              </div>
              {i < items.length - 1 ? <Arrow /> : null}
            </li>
          ))}
        </ol>
      ) : null}

      {kind === "checklist" ? (
        <ul className="space-y-2">
          {items.map((it, i) => (
            <li key={i} className="flex gap-3">
              <span aria-hidden="true" className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-success text-white">
                <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 8.5l3.2 3L13 4.5" />
                </svg>
              </span>
              <div>
                <p className="font-semibold">{it.label}</p>
                {it.detail ? <p className="text-sm text-muted">{it.detail}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      ) : null}

      {kind === "range" ? (
        <div>
          <div className="grid grid-cols-3 overflow-hidden rounded-xl text-center text-sm font-bold" role="img" aria-label={`${items[0].label}, ${items[1].label}, ${items[2].label}`}>
            <div className="bg-info-soft py-3 text-info">{items[0].label}</div>
            <div className="bg-success-soft py-3 text-success">{items[1].label}</div>
            <div className="bg-danger-soft py-3 text-danger">{items[2].label}</div>
          </div>
          <div className="mt-2 grid grid-cols-3 gap-2 text-sm">
            {items.map((it, i) => (
              <p key={i}>{it.detail}</p>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">{t("lesson.rangeNote")}</p>
        </div>
      ) : null}
    </figure>
  );
}
