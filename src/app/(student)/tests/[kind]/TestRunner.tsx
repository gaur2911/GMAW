"use client";

import { t } from "@/lib/i18n";
import { QuizGate } from "@/components/QuizGate";

export function TestRunner({ kind }: { kind: "pre" | "post" | "retention" }) {
  return (
    <QuizGate
      intro={t("tests.rules")}
      startLabel={t("tests.begin")}
      runner={{
        start: { kind },
        backHref: "/home",
        backLabel: t("common.backHome"),
        reportHref: (id) => (kind === "pre" ? null : `/tests/report/${id}`),
      }}
    />
  );
}
