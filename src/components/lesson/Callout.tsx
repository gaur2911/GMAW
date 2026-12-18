import type { ReactNode } from "react";

/**
 * Colour-coded boxes for the kinds of content in a lesson. Colour is never the only cue: each box
 * also carries a text label.
 *
 *   concept  blue    ideas and objectives
 *   key      orange  the one thing to remember
 *   example  green   worked examples
 *   watch    amber   common mistakes
 *   safety   red     safety
 *   action   orange  things to do at the machine
 */
export type CalloutTone = "concept" | "key" | "example" | "watch" | "safety" | "action";

const STYLE: Record<CalloutTone, { box: string; label: string }> = {
  concept: { box: "border-info bg-info-soft", label: "text-info" },
  key: { box: "border-primary bg-primary-soft", label: "text-primary" },
  example: { box: "border-success bg-success-soft", label: "text-success" },
  watch: { box: "border-warn bg-warn-soft", label: "text-warn" },
  safety: { box: "border-danger bg-danger-soft", label: "text-danger" },
  action: { box: "border-primary bg-primary-soft", label: "text-primary" },
};

export function Callout({ tone, label, children, className = "" }: { tone: CalloutTone; label: string; children: ReactNode; className?: string }) {
  const s = STYLE[tone];
  return (
    <aside className={`rounded-2xl border-l-8 p-4 ${s.box} ${className}`}>
      <p className={`mb-1 text-sm font-bold uppercase tracking-wide ${s.label}`}>{label}</p>
      <div className="space-y-2">{children}</div>
    </aside>
  );
}
