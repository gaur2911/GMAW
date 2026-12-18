import { describe, expect, it } from "vitest";
import { DEFAULT_MODULES, FOUR_TIER, TEST_BANK } from "@/lib/course/default";
import { courseToChunks } from "@/lib/course/default/chunks";

/**
 * The tutor answers from these chunks, so they must (a) cover every lesson, (b) never contain quiz or
 * test content, and (c) stay free of source names, credentials and emojis.
 */

const chunks = courseToChunks(DEFAULT_MODULES);
const all = chunks.map((c) => c.content).join("\n");

describe("default course chunks", () => {
  it("covers every unit: overview, sections, example, mistakes and exercise", () => {
    for (const m of DEFAULT_MODULES) {
      for (const u of m.units) {
        const mine = chunks.filter((c) => c.sectionTitle.startsWith(`${m.title} / ${u.title}:`));
        expect(mine.length, u.slug).toBeGreaterThanOrEqual(u.sections.length + 4);
        expect(mine.some((c) => c.sectionTitle.endsWith("common mistakes"))).toBe(true);
        expect(mine.some((c) => c.sectionTitle.endsWith("machine exercise"))).toBe(true);
      }
    }
  });

  it("has a course overview and one overview per module, so broad questions find an answer", () => {
    expect(chunks[0].sectionTitle).toBe("Course overview: what this course covers");
    for (const m of DEFAULT_MODULES) {
      expect(chunks[0].content, m.title).toContain(m.title);
      expect(chunks.some((c) => c.sectionTitle.startsWith("Module ") && c.sectionTitle.endsWith(`overview: ${m.title}`)), m.title).toBe(true);
    }
  });

  it("has sensible chunk sizes and sequential indexes", () => {
    chunks.forEach((c, i) => {
      expect(c.index).toBe(i);
      expect(c.tokenEstimate).toBeGreaterThan(20);
      expect(c.tokenEstimate).toBeLessThanOrEqual(850);
    });
  });

  it("leaves out quiz questions, test items and four-tier items", () => {
    const stems = [
      ...DEFAULT_MODULES.flatMap((m) => m.units.flatMap((u) => u.quiz.map((x) => x.stem))),
      ...DEFAULT_MODULES.flatMap((m) => m.units.flatMap((u) => u.sections.map((s) => s.check.question))),
      ...TEST_BANK.map((t) => t.q.stem),
      ...FOUR_TIER.map((f) => f.stem),
    ];
    expect(stems.length).toBeGreaterThan(100);
    for (const stem of stems) expect(all.includes(stem), stem).toBe(false);
  });

  it("names no documents, has no emojis, credentials or redaction marks", () => {
    expect(all).not.toMatch(/according to|the manual|user manual|page \d+|lincoln|impart/i);
    expect(all).not.toMatch(/\[REDACTED\]/);
    expect(all).not.toMatch(/\p{Extended_Pictographic}/u);
    expect(all).not.toMatch(/log in as administrator|administrator password|configure atweldsim|configure camera/i);
  });
});
