/**
 * Clean-up and validation of model output before it is saved.
 * The model is helpful but not always tidy: ids can repeat, a "single choice" question can
 * list two right answers, and so on. Anything that cannot be repaired is dropped.
 */

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "item";
}

export function titleWords(s: string): Set<string> {
  return new Set(
    s
      .toLowerCase()
      .replace(/[^a-z0-9 ]/g, " ")
      .split(/\s+/)
      .filter((w) => w.length > 2),
  );
}

/** Jaccard similarity of title words; used to keep unit ids stable between course versions. */
export function titleSimilarity(a: string, b: string): number {
  const A = titleWords(a);
  const B = titleWords(b);
  if (A.size === 0 || B.size === 0) return 0;
  let inter = 0;
  for (const w of A) if (B.has(w)) inter++;
  return inter / (A.size + B.size - inter);
}

export interface Option {
  id: string;
  text: string;
}

const LETTERS = "abcdefgh";

export interface CleanChoice {
  type: "single" | "multiple";
  options: Option[];
  correct_ids: string[];
}

/** Re-labels options a, b, c ... and checks the answer key. Returns null if the item is unusable. */
export function cleanChoice(
  options: Option[],
  correctIds: string[],
  declaredType: "single" | "multiple",
  minOptions = 3,
): CleanChoice | null {
  const seen = new Set<string>();
  const kept: Option[] = [];
  for (const o of options) {
    const text = o.text.trim();
    if (!text || seen.has(text.toLowerCase())) continue;
    seen.add(text.toLowerCase());
    kept.push({ id: o.id, text });
  }
  if (kept.length < minOptions || kept.length > 6) return null;

  const idMap = new Map<string, string>();
  const relabelled = kept.map((o, i) => {
    idMap.set(o.id, LETTERS[i]);
    return { id: LETTERS[i], text: o.text };
  });
  const correct = [...new Set(correctIds.map((id) => idMap.get(id)).filter((x): x is string => !!x))];
  if (correct.length === 0 || correct.length === relabelled.length) return null;

  const type = correct.length > 1 ? "multiple" : "single";
  void declaredType; // the answer key decides the type
  return { type, options: relabelled, correct_ids: correct.sort() };
}

export function cleanFourTier(item: {
  options: Option[];
  correct_id: string;
  reason_options: Option[];
  correct_reason_id: string;
}): { options: Option[]; correct_id: string; reason_options: Option[]; correct_reason_id: string } | null {
  // A four-tier answer may be a plain two-way choice (True or False, Yes or No).
  const answer = cleanChoice(item.options, [item.correct_id], "single", 2);
  const reason = cleanChoice(item.reason_options, [item.correct_reason_id], "single");
  if (!answer || !reason || answer.type !== "single" || reason.type !== "single") return null;
  return {
    options: answer.options,
    correct_id: answer.correct_ids[0],
    reason_options: reason.options,
    correct_reason_id: reason.correct_ids[0],
  };
}

/** Marks used in text that should never reach students. */
const SOURCE_LEAK =
  /\b(?:according to (?:the )?(?:manual|document|passage|text|guide|lincoln)|the (?:manual|passage|document) (?:says|states)|page \d+|\[P\d+\])/i;

export function leaksSource(text: string): boolean {
  return SOURCE_LEAK.test(text);
}

/** Removes "[P3]" style labels and trims; used on any generated student text. */
export function stripLabels(text: string): string {
  return text.replace(/\s*\[P\d+(?:\s*,\s*P?\d+)*\]/g, "").trim();
}
