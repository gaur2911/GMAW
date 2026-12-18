"use client";

import { useState } from "react";
import { t } from "@/lib/i18n";
import { Button, Pill } from "@/components/ui";

interface Item {
  id: string;
  research_id: string;
  question: string;
  reason: string;
  resolved: boolean;
  at: string;
}

/** Questions the tutor could not answer from the knowledge base. Add a document that covers them, then mark them handled. */
export function UnansweredList({ items }: { items: Item[] }) {
  const [done, setDone] = useState<Set<string>>(new Set(items.filter((i) => i.resolved).map((i) => i.id)));
  if (items.length === 0) return <p className="text-muted">{t("analytics.noUnanswered")}</p>;
  return (
    <ul className="space-y-3">
      {items.slice(0, 80).map((u) => (
        <li key={u.id} className="flex flex-wrap items-start justify-between gap-2 border-b border-border pb-2">
          <div className="min-w-0">
            <p>{u.question}</p>
            <p className="text-sm text-muted">
              {u.research_id} · {new Date(u.at).toLocaleDateString("en-IN")} · {u.reason}
            </p>
          </div>
          {done.has(u.id) ? (
            <Pill tone="success">{t("analytics.handled")}</Pill>
          ) : (
            <Button
              variant="secondary"
              onClick={async () => {
                await fetch(`/api/teacher/unanswered/${u.id}`, { method: "PATCH" });
                setDone((d) => new Set(d).add(u.id));
              }}
            >
              {t("analytics.markHandled")}
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
