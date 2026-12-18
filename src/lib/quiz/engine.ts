/**
 * Quiz and test logic that needs no database: marking, four-tier classification,
 * shuffling, weighted sampling and normalised gain. Unit-tested in tests/quiz.test.ts.
 */

export function shuffle<T>(items: T[], rng: () => number = Math.random): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A choice question is right only when the selected set equals the answer key exactly. */
export function isCorrectChoice(selected: string[], correct: string[]): boolean {
  const a = new Set(selected);
  const b = new Set(correct);
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

export type TierClass = "scientific_knowledge" | "misconception" | "lack_of_knowledge" | "lucky_guess";

export const CONFIDENT_FROM = 4; // on a 1 to 5 scale

/**
 * Four-tier classification (answer, confidence, reason, confidence in the reason).
 *   scientific_knowledge : right answer, right reason, sure of both
 *   lucky_guess          : right answer and reason but not sure
 *   misconception        : sure of both, yet the answer or the reason is wrong
 *   lack_of_knowledge    : wrong somewhere and not sure
 */
export function classifyFourTier(input: {
  answerCorrect: boolean;
  confidence: number | null;
  reasonCorrect: boolean;
  reasonConfidence: number | null;
}): TierClass {
  const sure = (input.confidence ?? 0) >= CONFIDENT_FROM && (input.reasonConfidence ?? 0) >= CONFIDENT_FROM;
  if (input.answerCorrect && input.reasonCorrect) return sure ? "scientific_knowledge" : "lucky_guess";
  return sure ? "misconception" : "lack_of_knowledge";
}

/** Items of a four-tier question count as correct only when both the answer and the reason are right. */
export function itemScore(isFourTier: boolean, answerCorrect: boolean, reasonCorrect: boolean | null): boolean {
  return isFourTier ? answerCorrect && reasonCorrect === true : answerCorrect;
}

/** Hake's normalised gain, in percent points: (post - pre) / (100 - pre). Null when pre is already 100. */
export function normalizedGain(pre: number, post: number): number | null {
  if (pre >= 100) return null;
  return Math.round(((post - pre) / (100 - pre)) * 1000) / 1000;
}

/**
 * Picks `count` items without repeats, favouring topics where the student has been weaker.
 * `accuracyByTopic` maps a topic to a 0 to 1 accuracy. Unseen topics get a medium weight.
 */
export function pickWeighted<T extends { topic_tag: string | null }>(
  pool: T[],
  accuracyByTopic: Map<string, number>,
  count: number,
  rng: () => number = Math.random,
): T[] {
  const remaining = pool.map((item) => ({
    item,
    weight: item.topic_tag && accuracyByTopic.has(item.topic_tag) ? 1 + (1 - accuracyByTopic.get(item.topic_tag)!) * 3 : 2,
  }));
  const out: T[] = [];
  while (out.length < count && remaining.length > 0) {
    const total = remaining.reduce((s, r) => s + r.weight, 0);
    let x = rng() * total;
    let idx = 0;
    for (; idx < remaining.length - 1; idx++) {
      x -= remaining[idx].weight;
      if (x <= 0) break;
    }
    out.push(remaining[idx].item);
    remaining.splice(idx, 1);
  }
  return out;
}

export const percent = (correct: number, total: number) => (total === 0 ? 0 : Math.round((correct / total) * 10000) / 100);
