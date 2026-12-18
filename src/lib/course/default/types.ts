/**
 * Shapes and small helpers for the DEFAULT GMAW COURSE, which is written by hand from the reference
 * documents (the AT Weldsim machine manual, the machine SOP, the troubleshooting sheet and the GMAW
 * product and procedure guide). The loader (scripts/load-default-course.ts) turns these definitions into
 * database rows, using the same cleaning rules as AI-generated content.
 *
 * Writing rules (the same rules the AI course writer follows):
 *   - Only facts the documents support. Never invent a number. Where the documents give no exact value,
 *     say "as shown on your machine's screen".
 *   - Stay with the GMAW process.
 *   - No names of documents, no page numbers, no "according to".
 *   - Never include passwords or administrator-only procedures: say "ask your teacher or technician".
 *   - Plain English, metric units, no emojis.
 */

export type Bloom = "remember" | "understand" | "apply" | "analyse" | "evaluate" | "create";
export type Difficulty = "easy" | "medium" | "hard";

export interface QDef {
  stem: string;
  /** Right answer(s). One entry makes a single-choice question; more make a multiple-choice question. */
  right: string[];
  wrong: string[];
  why: string;
  topic: string;
  bloom: Bloom;
  diff: Difficulty;
  /** Set when a wrong option reflects a common misunderstanding. */
  misconception?: string;
}

/** Short builder for a single-choice question. The first right answer is the key. */
export function q(stem: string, right: string | string[], wrong: string[], why: string, topic: string, bloom: Bloom = "understand", diff: Difficulty = "easy", misconception?: string): QDef {
  return { stem, right: Array.isArray(right) ? right : [right], wrong, why, topic, bloom, diff, misconception };
}

export type InfoKind = "steps" | "comparison" | "key_facts" | "cause_effect" | "checklist" | "range";
export interface InfoDef {
  kind: InfoKind;
  title: string;
  items: [label: string, detail: string][];
}

export interface CheckDef {
  question: string;
  right: string;
  wrong: string[];
  why: string;
}

export interface SectionDef {
  heading: string;
  key: string;
  /** Markdown. Tables are welcome where they compare things. */
  body: string;
  info?: InfoDef;
  /** Static diagram ids from lib/diagrams/catalog.ts */
  diagrams?: string[];
  check: CheckDef;
}

export interface ExerciseDef {
  title: string;
  objective: string;
  setup: { joint: string; position: string; material: string; thickness: string; filler: string; gas: string; difficulty_level: string; number_of_passes: string };
  targets: [parameter: string, target: string][];
  steps: string[];
  checklist: string[];
}

export interface UnitDef {
  slug: string;
  title: string;
  summary: string;
  objectives: string[];
  searchQueries: string[];
  sections: SectionDef[];
  example: { heading: string; scenario: string; steps: string[]; takeaway: string };
  mistakes: [mistake: string, fix: string][];
  quiz: QDef[];
  exercise: ExerciseDef;
}

export interface ModuleDef {
  slug: string;
  title: string;
  summary: string;
  objectives: string[];
  /** Interactive diagram ids (lib/diagrams/catalog.ts). */
  interactive: string[];
  units: UnitDef[];
}

export interface TestItemDef {
  pair: string;
  form: "A" | "B";
  q: QDef;
}

export interface FourTierDef {
  pair: string;
  form: "A" | "B";
  stem: string;
  right: string;
  wrong: string[];
  reasonRight: string;
  reasonWrong: string[];
  topic: string;
  misconceptionTag: string;
  misconceptionNote: string;
  explanation: string;
  bloom: Bloom;
}

/** Shared wording for the machine's own numbers. */
export const AS_SHOWN = "As shown on your machine's screen";
export const FOLLOW_EXERCISE = "As offered by the exercise your teacher assigns";
