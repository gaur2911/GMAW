"use client";

import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";

/** Light / dark / follow-device switch. The choice is remembered in this browser only. */
export function ThemeToggle() {
  const [mode, setMode] = useState<"auto" | "light" | "dark">("auto");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("theme");
      if (saved === "light" || saved === "dark") setMode(saved);
    } catch {
      /* ignore */
    }
  }, []);

  function choose(next: "auto" | "light" | "dark") {
    setMode(next);
    try {
      if (next === "auto") {
        localStorage.removeItem("theme");
        document.documentElement.removeAttribute("data-theme");
      } else {
        localStorage.setItem("theme", next);
        document.documentElement.setAttribute("data-theme", next);
      }
    } catch {
      /* ignore */
    }
  }

  const opts: { id: "auto" | "light" | "dark"; label: string }[] = [
    { id: "auto", label: t("theme.auto") },
    { id: "light", label: t("theme.light") },
    { id: "dark", label: t("theme.dark") },
  ];

  return (
    <div role="radiogroup" aria-label={t("theme.label")} className="inline-flex rounded-xl border border-border bg-surface p-1">
      {opts.map((o) => (
        <button
          key={o.id}
          role="radio"
          aria-checked={mode === o.id}
          onClick={() => choose(o.id)}
          className={`min-h-10 rounded-lg px-3 text-sm font-medium ${mode === o.id ? "bg-primary text-primary-fg" : "text-text hover:bg-surface-2"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
