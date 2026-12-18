import { describe, expect, it } from "vitest";
import { classifyFourTier, isCorrectChoice, itemScore, normalizedGain, pickWeighted, shuffle, percent } from "@/lib/quiz/engine";

describe("marking", () => {
  it("needs the exact set of answers", () => {
    expect(isCorrectChoice(["a"], ["a"])).toBe(true);
    expect(isCorrectChoice(["a", "b"], ["b", "a"])).toBe(true);
    expect(isCorrectChoice(["a"], ["a", "b"])).toBe(false);
    expect(isCorrectChoice(["a", "c"], ["a", "b"])).toBe(false);
    expect(isCorrectChoice([], ["a"])).toBe(false);
  });
  it("counts a four-tier item only when answer and reason are both right", () => {
    expect(itemScore(true, true, true)).toBe(true);
    expect(itemScore(true, true, false)).toBe(false);
    expect(itemScore(false, true, null)).toBe(true);
  });
  it("computes percentages", () => {
    expect(percent(7, 10)).toBe(70);
    expect(percent(0, 0)).toBe(0);
  });
});

describe("four-tier classification", () => {
  it("separates knowledge, guesses, misconceptions and gaps", () => {
    expect(classifyFourTier({ answerCorrect: true, confidence: 5, reasonCorrect: true, reasonConfidence: 4 })).toBe("scientific_knowledge");
    expect(classifyFourTier({ answerCorrect: true, confidence: 2, reasonCorrect: true, reasonConfidence: 5 })).toBe("lucky_guess");
    expect(classifyFourTier({ answerCorrect: false, confidence: 5, reasonCorrect: false, reasonConfidence: 5 })).toBe("misconception");
    expect(classifyFourTier({ answerCorrect: true, confidence: 5, reasonCorrect: false, reasonConfidence: 5 })).toBe("misconception");
    expect(classifyFourTier({ answerCorrect: false, confidence: 2, reasonCorrect: false, reasonConfidence: 3 })).toBe("lack_of_knowledge");
  });
});

describe("normalised gain", () => {
  it("follows Hake's formula", () => {
    expect(normalizedGain(40, 70)).toBe(0.5);
    expect(normalizedGain(50, 50)).toBe(0);
    expect(normalizedGain(60, 40)).toBe(-0.5);
    expect(normalizedGain(100, 100)).toBeNull();
  });
});

describe("sampling", () => {
  it("shuffles without losing items", () => {
    const out = shuffle([1, 2, 3, 4, 5, 6]);
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it("picks unique items and prefers weak topics", () => {
    const pool = [
      ...Array.from({ length: 20 }, (_, i) => ({ id: `w${i}`, topic_tag: "weak" })),
      ...Array.from({ length: 20 }, (_, i) => ({ id: `s${i}`, topic_tag: "strong" })),
    ];
    const acc = new Map([["weak", 0.1], ["strong", 1]]);
    let weakCount = 0;
    for (let run = 0; run < 50; run++) {
      const picked = pickWeighted(pool, acc, 10);
      expect(new Set(picked.map((p) => p.id)).size).toBe(10);
      weakCount += picked.filter((p) => p.topic_tag === "weak").length;
    }
    expect(weakCount / 50).toBeGreaterThan(5.5);
  });
});
