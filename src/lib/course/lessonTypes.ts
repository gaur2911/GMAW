/**
 * Shapes of the structured extras stored in theory_items.data (JSON).
 * A lesson section is Markdown text PLUS optional structured parts that the lesson screen draws
 * as colour-coded boxes, infographics and a check-yourself question. If `data` is empty the screen
 * simply shows the Markdown, so older or rewritten items still display.
 */

export const INFOGRAPHIC_KINDS = ["steps", "comparison", "key_facts", "cause_effect", "checklist", "range"] as const;
export type InfographicKind = (typeof INFOGRAPHIC_KINDS)[number];

export interface Infographic {
  kind: InfographicKind;
  title: string;
  items: { label: string; detail: string }[];
}

export interface CheckQuestion {
  question: string;
  options: { id: string; text: string }[];
  correct_id: string;
  explanation: string;
}

export interface SectionData {
  key_idea?: string | null;
  infographic?: Infographic | null;
  check?: CheckQuestion | null;
}

export interface ExampleData {
  scenario: string;
  steps: string[];
  takeaway: string;
}

export interface MistakesData {
  pairs: { mistake: string; fix: string }[];
}

export type LessonItemData = SectionData & Partial<ExampleData> & Partial<MistakesData>;

/** Checks an infographic from the model: right number of items for its kind, or it is dropped. */
export function cleanInfographic(raw: { kind: string; title: string; items: { label: string; detail: string }[] } | null | undefined): Infographic | null {
  if (!raw || !(INFOGRAPHIC_KINDS as readonly string[]).includes(raw.kind)) return null;
  const items = raw.items.map((i) => ({ label: i.label.trim(), detail: i.detail.trim() })).filter((i) => i.label);
  const n = items.length;
  const ok =
    (raw.kind === "range" && n === 3) ||
    (raw.kind === "comparison" && n >= 2 && n <= 4) ||
    (raw.kind === "key_facts" && n >= 2 && n <= 4) ||
    (raw.kind === "cause_effect" && n >= 2 && n <= 5) ||
    (raw.kind === "steps" && n >= 2 && n <= 7) ||
    (raw.kind === "checklist" && n >= 2 && n <= 8);
  return ok ? { kind: raw.kind as InfographicKind, title: raw.title.trim(), items } : null;
}

/** Plain text of an infographic, for the fact-checker. */
export function infographicText(i: Infographic): string {
  return `${i.kind}: ${i.title}\n${i.items.map((x) => `- ${x.label}: ${x.detail}`).join("\n")}`;
}

export function checkText(c: CheckQuestion): string {
  return `Question: ${c.question}\n${c.options.map((o) => `${o.id}) ${o.text}${o.id === c.correct_id ? " [CORRECT]" : ""}`).join("\n")}\nExplanation: ${c.explanation}`;
}
