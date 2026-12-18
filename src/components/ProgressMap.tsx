import Link from "next/link";
import type { CourseView, UnitView } from "@/lib/progress";
import { t } from "@/lib/i18n";

/**
 * The progress map on the home screen. Each module is a weld bead running down the page: the bead
 * is "filled in" up to the last finished unit, and each unit is a station on it. State is shown by
 * shape and text as well as colour (a tick for done, a number otherwise, a bar for locked).
 */
const NODE: Record<UnitView["status"], string> = {
  locked: "border-border bg-surface-2 text-muted",
  available: "border-primary bg-surface text-primary",
  in_progress: "border-info bg-info-soft text-info",
  done: "border-success bg-success text-white",
};

function Node({ status, n }: { status: UnitView["status"]; n: number }) {
  return (
    <span aria-hidden="true" className={`z-[1] flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[3px] text-base font-bold ${NODE[status]}`}>
      {status === "done" ? (
        <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 8.5l3.2 3L13 4.5" />
        </svg>
      ) : status === "locked" ? (
        <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <rect x="3.5" y="7" width="9" height="6.5" rx="1.5" />
          <path d="M5.5 7V5.2a2.5 2.5 0 015 0V7" />
        </svg>
      ) : (
        n
      )}
    </span>
  );
}

export function ProgressMap({ course }: { course: CourseView }) {
  return (
    <div className="space-y-6">
      {course.modules.map((m, mi) => {
        const done = m.units.filter((u) => u.status === "done").length;
        return (
          <section key={m.id} aria-label={m.title}>
            {m.origin === "addon" && course.modules[mi - 1]?.origin !== "addon" ? <p className="mb-3 rounded-xl bg-info-soft px-3 py-2 text-sm font-bold text-info">{t("learn.extra")}</p> : null}
            <div className="mb-2 flex items-baseline justify-between gap-3">
              <h3 className="text-base font-bold">
                {m.position}. {m.title}
              </h3>
              <span className="shrink-0 text-sm text-muted">{t("map.moduleProgress", { done, total: m.units.length })}</span>
            </div>
            <ol className="relative">
              {m.units.map((u, i) => {
                const last = i === m.units.length - 1;
                // The segment below this station is filled when this unit is finished.
                const filled = u.status === "done";
                const body = (
                  <>
                    <span className="block font-semibold leading-snug">{u.title}</span>
                    <span className="block text-sm text-muted">
                      {t(`unit.status.${u.status}`)}
                      {u.best_quiz_score != null ? ` · ${t("unit.best", { n: Math.round(u.best_quiz_score) })}` : ""}
                    </span>
                  </>
                );
                return (
                  <li key={u.id} className="relative flex gap-3 pb-3 last:pb-0">
                    {!last ? <span aria-hidden="true" className={`absolute left-[18px] top-10 h-[calc(100%-2.5rem)] w-1.5 rounded-full ${filled ? "bg-success" : "bg-border"}`} /> : null}
                    <Node status={u.status} n={i + 1} />
                    {u.status === "locked" ? (
                      <div aria-disabled="true" className="min-h-12 flex-1 rounded-xl border-2 border-border bg-surface-2 px-3 py-2 text-muted">
                        {body}
                      </div>
                    ) : (
                      <Link href={`/learn/${u.id}`} className={`block min-h-12 flex-1 rounded-xl border-2 px-3 py-2 ${u.status === "available" ? "border-primary bg-surface" : u.status === "in_progress" ? "border-info bg-info-soft" : "border-success bg-success-soft"}`}>
                        {body}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
