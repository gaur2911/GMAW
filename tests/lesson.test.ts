import { describe, expect, it } from "vitest";
import { cleanInfographic } from "@/lib/course/lessonTypes";
import { DIAGRAMS, INTERACTIVE_IDS, cleanInteractiveIds, defaultInteractiveFor, isInteractiveId } from "@/lib/diagrams/catalog";

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ label: `Item ${i + 1}`, detail: "detail" }));

describe("cleanInfographic", () => {
  it("accepts the right number of items for each kind", () => {
    expect(cleanInfographic({ kind: "range", title: "Speed", items: items(3) })).not.toBeNull();
    expect(cleanInfographic({ kind: "steps", title: "Set-up", items: items(4) })).not.toBeNull();
    expect(cleanInfographic({ kind: "comparison", title: "Modes", items: items(2) })).not.toBeNull();
  });
  it("drops an infographic with the wrong number of items or an unknown kind", () => {
    expect(cleanInfographic({ kind: "range", title: "Speed", items: items(2) })).toBeNull();
    expect(cleanInfographic({ kind: "key_facts", title: "Facts", items: items(1) })).toBeNull();
    expect(cleanInfographic({ kind: "pie_chart", title: "Nope", items: items(3) })).toBeNull();
    expect(cleanInfographic(null)).toBeNull();
  });
  it("trims text and ignores items without a label", () => {
    const r = cleanInfographic({ kind: "checklist", title: " Check ", items: [{ label: " A ", detail: " x " }, { label: "", detail: "y" }, { label: "B", detail: "z" }] });
    expect(r?.items).toEqual([{ label: "A", detail: "x" }, { label: "B", detail: "z" }]);
    expect(r?.title).toBe("Check");
  });
});

describe("interactive diagrams", () => {
  it("has the eight interactive diagrams and keeps them out of the static list sense", () => {
    expect(INTERACTIVE_IDS.length).toBe(8);
    expect(DIAGRAMS.filter((d) => d.interactive).map((d) => d.id).sort()).toEqual([...INTERACTIVE_IDS].sort());
  });
  it("keeps valid ids, removes unknown and duplicate ids, and limits to two", () => {
    const r = cleanInteractiveIds(["defect-diagnoser", "nonsense", "defect-diagnoser", "torch-angle-explorer", "parameter-explorer"], "Defects");
    expect(r).toEqual(["defect-diagnoser", "torch-angle-explorer"]);
    expect(r.every(isInteractiveId)).toBe(true);
  });
  it("falls back to sensible defaults from the module title", () => {
    expect(cleanInteractiveIds([], "Defects and troubleshooting")).toContain("defect-diagnoser");
    expect(cleanInteractiveIds([], "Safety and machine basics")).toContain("control-panel-explorer");
    expect(defaultInteractiveFor("Something unrelated").length).toBeGreaterThan(0);
  });
});
