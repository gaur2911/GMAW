import { describe, expect, it } from "vitest";
import { IMI, NASA_TLX, NEEDS, SUS, scoreSurvey, validateResponses } from "@/lib/surveys/definitions";

const all = (def: { items: { id: string }[] }, v: number) => Object.fromEntries(def.items.map((i) => [i.id, v]));

describe("SUS", () => {
  it("scores 100 for the best possible answers and 0 for the worst", () => {
    const best = Object.fromEntries(SUS.items.map((it, i) => [it.id, i % 2 === 0 ? 5 : 1]));
    const worst = Object.fromEntries(SUS.items.map((it, i) => [it.id, i % 2 === 0 ? 1 : 5]));
    expect(scoreSurvey(SUS, best).sus).toBe(100);
    expect(scoreSurvey(SUS, worst).sus).toBe(0);
    expect(scoreSurvey(SUS, all(SUS, 3)).sus).toBe(50);
  });
});

describe("NASA-TLX", () => {
  it("returns the raw mean and each subscale", () => {
    const s = scoreSurvey(NASA_TLX, { tlx_mental: 60, tlx_physical: 20, tlx_temporal: 40, tlx_performance: 30, tlx_effort: 50, tlx_frustration: 10 });
    // performance 30 means "not very successful", which is a workload of 70
    expect(s.performance).toBe(70);
    expect(s.raw_tlx).toBe(41.67);
    expect(s.mental_demand).toBe(60);
  });
});

describe("IMI and need satisfaction", () => {
  it("reverses negatively worded items", () => {
    const answers = all(IMI, 7);
    answers.imi3 = 1; // boring (reverse) strongly agree -> counts as 1 enjoyment... 7 - 1 + 1 = 7
    const s = scoreSurvey(IMI, answers);
    expect(s.interest_enjoyment).toBe(7);
    const n = scoreSurvey(NEEDS, all(NEEDS, 4));
    expect(n.autonomy).toBe(4);
    expect(Object.keys(n).sort()).toEqual(["autonomy", "competence", "relatedness"]);
  });
});

describe("validation", () => {
  it("requires every item inside the scale", () => {
    expect(validateResponses(SUS, all(SUS, 3))).toBeNull();
    expect(validateResponses(SUS, { ...all(SUS, 3), sus1: 9 })).not.toBeNull();
    expect(validateResponses(SUS, { sus1: 3 })).not.toBeNull();
  });
});
