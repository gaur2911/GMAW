import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { en } from "@/lib/i18n/en";

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

describe("i18n", () => {
  const files = walk(path.join(process.cwd(), "src"));
  const keys = new Set<string>();
  for (const f of files) {
    const s = fs.readFileSync(f, "utf8");
    for (const m of s.matchAll(/\bt\(\s*"([A-Za-z0-9_.+\-]+)"/g)) keys.add(m[1]);
  }

  it("has text for every literal t(\"key\") used in the source", () => {
    const missing = [...keys].filter((k) => !(k in en));
    expect(missing).toEqual([]);
  });

  it("has text for the keys that are built dynamically", () => {
    const dynamic = [
      ...["id", "name", "mastered", "completion", "quiz", "results", "tutor", "points", "last"].map((x) => `analytics.col.${x}`),
      ...["participants", "prepost", "quiz_items", "submissions", "tutor_log", "unanswered", "surveys", "engagement", "events"].map((x) => `analytics.export.${x}`),
      ...["overview", "learning", "tutor", "research"].map((x) => `analytics.tab.${x}`),
      ...["queued", "extracting", "chunking", "embedding", "ready", "failed"].map((x) => `kb.status.${x}`),
      ...["porosity", "spatter", "inclusion"].map((x) => `review.defect.${x}`),
      ...["pre", "post", "retention"].flatMap((x) => [`tests.${x}`, `tests.${x}Intro`]),
      ...["locked", "available", "in_progress", "done"].map((x) => `unit.status.${x}`),
      ...["torch", "light", "workpiece", "position", "noMove", "save"].map((x) => `check.${x}`),
    ];
    expect(dynamic.filter((k) => !(k in en))).toEqual([]);
  });

  it("contains no emojis", () => {
    const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    expect(Object.entries(en).filter(([, v]) => emoji.test(v))).toEqual([]);
  });
});
