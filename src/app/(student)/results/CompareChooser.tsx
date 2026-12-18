"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { Button, Card, inputClass } from "@/components/ui";

/** Pick any two saved attempts to compare side by side. */
export function CompareChooser({ options }: { options: { id: string; label: string }[] }) {
  const router = useRouter();
  const [a, setA] = useState(options[0]?.id ?? "");
  const [b, setB] = useState(options[options.length - 1]?.id ?? "");
  return (
    <Card className="space-y-2">
      <h3 className="font-semibold">{t("compare.choose")}</h3>
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <select aria-label={t("compare.first")} className={inputClass} value={a} onChange={(e) => setA(e.target.value)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <select aria-label={t("compare.second")} className={inputClass} value={b} onChange={(e) => setB(e.target.value)}>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <Button disabled={!a || !b || a === b} onClick={() => router.push(`/results/compare?a=${a}&b=${b}`)}>
          {t("compare.go")}
        </Button>
      </div>
    </Card>
  );
}
