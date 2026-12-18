"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";
import { TutorChat } from "@/components/TutorChat";

/** Floating tutor button on every student page. Knows which unit the student is looking at. */
export function TutorWidget() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Unit pages look like /learn/<unit id>/...
  const unitId = /^\/learn\/([0-9a-f-]{36})/.exec(pathname)?.[1] ?? null;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (pathname.startsWith("/tutor")) return null; // the Tutor page already is the chat

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label={t("tutor.open")}
        className="fixed bottom-20 right-4 z-30 flex h-14 items-center gap-2 rounded-full bg-primary px-5 text-base font-semibold text-primary-fg shadow-lg"
      >
        {t("tutor.fab")}
      </button>
      {open ? (
        <div className="fixed inset-0 z-40 flex items-end bg-black/50 sm:items-center sm:justify-center" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t("tutor.title")}
            className="flex h-[85dvh] w-full flex-col rounded-t-3xl bg-bg p-4 sm:h-[640px] sm:max-w-lg sm:rounded-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">{t("tutor.title")}</h2>
              <button onClick={() => setOpen(false)} className="min-h-11 rounded-xl px-3 font-medium hover:bg-surface-2">
                {t("common.close")}
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <TutorChat unitId={unitId} />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
