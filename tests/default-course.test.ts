import { describe, expect, it } from "vitest";
import { allStudentText, buildCourseRows } from "@/lib/course/default/build";
import { DEFAULT_MODULES } from "@/lib/course/default";
import { leaksSource } from "@/lib/course/normalize";
import { isDiagramId, isInteractiveId } from "@/lib/diagrams/catalog";
import { isReferenceFilename } from "@/lib/course/default/core";

const rows = buildCourseRows();
const units = rows.modules.flatMap((m) => m.units);

describe("reference documents", () => {
  it("are recognised by their usual file names, and ordinary uploads are not", () => {
    for (const n of ["ATWeldsim_UserManual_2023.0.0.pdf", "ATWeldsim Dos and Don'ts.pdf", "ATWeldsim_Troubleshooting_and_remedies.pdf", "Lincoln_GMAW_Product_and_Procedure_Selection.pdf"]) expect(isReferenceFilename(n), n).toBe(true);
    for (const n of ["My notes on shielding gas.docx", "SMAW electrodes.pdf", "week1.pptx"]) expect(isReferenceFilename(n), n).toBe(false);
  });
});

describe("default GMAW course", () => {
  it("has 4 to 6 modules and up to 18 units, with unique slugs", () => {
    expect(rows.modules.length).toBeGreaterThanOrEqual(4);
    expect(rows.modules.length).toBeLessThanOrEqual(6);
    expect(units.length).toBeLessThanOrEqual(18);
    expect(new Set(units.map((u) => u.slug)).size).toBe(units.length);
    expect(new Set(rows.modules.map((m) => m.slug)).size).toBe(rows.modules.length);
  });

  it("gives every unit a full lesson, a quiz of 8 or more, and an exercise", () => {
    for (const u of units) {
      const sections = u.theory.filter((t) => t.kind === "section");
      expect(sections.length, u.slug).toBeGreaterThanOrEqual(3);
      expect(u.theory.some((t) => t.kind === "worked_example"), u.slug).toBe(true);
      expect(u.theory.some((t) => t.kind === "common_mistakes"), u.slug).toBe(true);
      expect(u.quiz.length, u.slug).toBeGreaterThanOrEqual(8);
      expect(u.quiz.length, u.slug).toBeLessThanOrEqual(15);
      expect(u.exercise.machine_steps.length, u.slug).toBeGreaterThanOrEqual(4);
      expect(u.exercise.analysis_checklist.length, u.slug).toBeGreaterThanOrEqual(3);
      for (const s of sections) {
        expect(s.data.key_idea, `${u.slug}/${s.heading}`).toBeTruthy();
        expect(s.data.check, `${u.slug}/${s.heading}`).toBeTruthy();
      }
    }
  });

  it("uses infographics and tables across the course", () => {
    const sections = units.flatMap((u) => u.theory.filter((t) => t.kind === "section"));
    expect(sections.filter((s) => s.data.infographic).length).toBeGreaterThanOrEqual(15);
    expect(sections.filter((s) => /^\|.+\|$/m.test(s.body_md)).length).toBeGreaterThanOrEqual(8);
  });

  it("has valid answer keys: a single key for single choice, keys inside the options", () => {
    const all = [...units.flatMap((u) => u.quiz), ...rows.testBank, ...rows.fourTier];
    for (const q of all) {
      // A four-tier answer may be a plain two-way choice (True or False).
      expect(q.options.length).toBeGreaterThanOrEqual("is_four_tier" in q ? 2 : 3);
      expect(q.correct_ids.length).toBeGreaterThan(0);
      expect(q.correct_ids.length).toBeLessThan(q.options.length);
      for (const id of q.correct_ids) expect(q.options.some((o) => o.id === id)).toBe(true);
      expect(q.type).toBe(q.correct_ids.length > 1 ? "multiple" : "single");
    }
  });

  it("does not always put the right answer first", () => {
    const first = units.flatMap((u) => u.quiz).filter((q) => q.correct_ids[0] === "a").length;
    const total = units.flatMap((u) => u.quiz).length;
    expect(first / total).toBeLessThan(0.45);
  });

  it("has at least 10 four-tier items in matched A and B pairs", () => {
    expect(rows.fourTier.length).toBeGreaterThanOrEqual(10);
    for (const f of rows.fourTier) {
      expect(f.reason_options.length).toBeGreaterThanOrEqual(3);
      expect(f.reason_options.some((o) => o.id === f.correct_reason_id)).toBe(true);
    }
    const pairs = new Map<string, Set<string>>();
    for (const f of rows.fourTier) pairs.set(f.pair_key, (pairs.get(f.pair_key) ?? new Set()).add(f.form));
    for (const [k, forms] of pairs) expect([...forms].sort(), k).toEqual(["A", "B"]);
  });

  it("has a test bank of 20 to 30 items in matched A and B pairs", () => {
    expect(rows.testBank.length).toBeGreaterThanOrEqual(20);
    expect(rows.testBank.length).toBeLessThanOrEqual(30);
    const pairs = new Map<string, Set<string>>();
    for (const t of rows.testBank) pairs.set(t.pair_key, (pairs.get(t.pair_key) ?? new Set()).add(t.form));
    for (const [k, forms] of pairs) expect([...forms].sort(), k).toEqual(["A", "B"]);
    expect(rows.testBank.filter((t) => t.form === "A").length).toBe(rows.testBank.filter((t) => t.form === "B").length);
  });

  it("uses only known diagrams", () => {
    for (const m of DEFAULT_MODULES) {
      expect(m.interactive.length).toBeGreaterThanOrEqual(1);
      for (const id of m.interactive) expect(isInteractiveId(id), id).toBe(true);
      for (const u of m.units) for (const s of u.sections) for (const d of s.diagrams ?? []) expect(isDiagramId(d), d).toBe(true);
    }
  });

  it("never names a source, shows no page numbers, no emojis and no credentials", () => {
    const text = allStudentText();
    for (const t of text) {
      expect(leaksSource(t), t.slice(0, 60)).toBe(false);
      expect(/\b(manual|handbook|lincoln|pdf|according to)\b/i.test(t), t.slice(0, 60)).toBe(false);
      expect(/\p{Extended_Pictographic}/u.test(t), t.slice(0, 60)).toBe(false);
      expect(/\b1111\b/.test(t), t.slice(0, 60)).toBe(false);
      expect(/administrator password/i.test(t), t.slice(0, 60)).toBe(false);
    }
  });
});
