import { cleanChoice, cleanFourTier, slugify, stripLabels, type Option } from "@/lib/course/normalize";
import { cleanInfographic, type LessonItemData } from "@/lib/course/lessonTypes";
import { cleanDiagramIds, cleanInteractiveIds } from "@/lib/diagrams/catalog";
import { DEFAULT_MODULES, FOUR_TIER, TEST_BANK } from "./index";
import type { QDef } from "./types";

/**
 * Turns the hand-written default course into database-ready rows, using the same cleaning rules that
 * AI-generated content goes through. Pure code (no database), so it can be tested.
 */

const LETTERS = "abcdefgh";

/** Puts the right answer(s) at spread-out positions so the key is not always "a". The app shuffles items too. */
export function arrange(right: string[], wrong: string[], seed: number): { options: Option[]; correct: string[] } {
  const n = right.length + wrong.length;
  const slots = new Set<number>();
  let pos = seed % n;
  for (let i = 0; i < right.length; i++) {
    while (slots.has(pos)) pos = (pos + 1) % n;
    slots.add(pos);
    pos = (pos + 2) % n;
  }
  const r = [...right];
  const w = [...wrong];
  const options: Option[] = [];
  const correct: string[] = [];
  for (let i = 0; i < n; i++) {
    const id = LETTERS[i];
    if (slots.has(i)) {
      options.push({ id, text: r.shift()! });
      correct.push(id);
    } else options.push({ id, text: w.shift()! });
  }
  return { options, correct };
}

function questionRow(def: QDef, seed: number) {
  const a = arrange(def.right, def.wrong, seed);
  const clean = cleanChoice(a.options, a.correct, def.right.length > 1 ? "multiple" : "single");
  if (!clean) throw new Error(`Unusable question: ${def.stem}`);
  return {
    type: clean.type,
    stem: stripLabels(def.stem),
    options: clean.options,
    correct_ids: clean.correct_ids,
    explanation: stripLabels(def.why),
    topic_tag: slugify(def.topic),
    misconception_tag: def.misconception ? slugify(def.misconception) : null,
    difficulty: def.diff,
    bloom_level: def.bloom,
    grounded: true,
  };
}

export function buildCourseRows() {
  let seed = 0;
  const modules = DEFAULT_MODULES.map((m, mi) => ({
    slug: m.slug,
    position: mi + 1,
    title: m.title,
    summary: m.summary,
    objectives: m.objectives,
    interactive_ids: cleanInteractiveIds(m.interactive, m.title),
    units: m.units.map((u, ui) => {
      const theory = [
        ...u.sections.map((s) => {
          const info = s.info ? cleanInfographic({ kind: s.info.kind, title: s.info.title, items: s.info.items.map(([label, detail]) => ({ label, detail })) }) : null;
          if (s.info && !info) throw new Error(`Bad infographic in "${s.heading}"`);
          const a = arrange([s.check.right], s.check.wrong, seed++);
          const chk = cleanChoice(a.options, a.correct, "single");
          if (!chk) throw new Error(`Bad check question in "${s.heading}"`);
          const data: LessonItemData = {
            key_idea: s.key,
            infographic: info,
            check: { question: s.check.question, options: chk.options, correct_id: chk.correct_ids[0], explanation: s.check.why },
          };
          return { kind: "section" as const, heading: s.heading, body_md: s.body.trim(), diagram_ids: cleanDiagramIds(s.diagrams ?? []), data };
        }),
        {
          kind: "worked_example" as const,
          heading: u.example.heading,
          body_md: `${u.example.scenario}\n\n${u.example.steps.map((x, i) => `${i + 1}. ${x}`).join("\n")}\n\n${u.example.takeaway}`,
          diagram_ids: [] as string[],
          data: { scenario: u.example.scenario, steps: u.example.steps, takeaway: u.example.takeaway } as LessonItemData,
        },
        {
          kind: "common_mistakes" as const,
          heading: "Common mistakes",
          body_md: u.mistakes.map(([a, b]) => `- **Mistake:** ${a}\n  **Fix:** ${b}`).join("\n"),
          diagram_ids: [] as string[],
          data: { pairs: u.mistakes.map(([mistake, fix]) => ({ mistake, fix })) } as LessonItemData,
        },
      ];
      return {
        slug: u.slug,
        position: ui + 1,
        title: u.title,
        summary: u.summary,
        objectives: u.objectives,
        kb_queries: u.searchQueries,
        theory,
        quiz: u.quiz.map((d) => questionRow(d, seed++)),
        exercise: {
          title: u.exercise.title,
          objective: u.exercise.objective,
          setup: u.exercise.setup,
          targets: u.exercise.targets.map(([parameter, target]) => ({ parameter, target })),
          machine_steps: u.exercise.steps,
          analysis_checklist: u.exercise.checklist,
          grounded: true,
        },
      };
    }),
  }));

  const fourTier = FOUR_TIER.map((f, i) => {
    const ans = arrange([f.right], f.wrong, i);
    const rea = arrange([f.reasonRight], f.reasonWrong, i + 1);
    const c = cleanFourTier({ options: ans.options, correct_id: ans.correct[0], reason_options: rea.options, correct_reason_id: rea.correct[0] });
    if (!c) throw new Error(`Unusable four-tier item: ${f.stem}`);
    return {
      pool: "misconception" as const,
      form: f.form,
      pair_key: slugify(f.pair),
      position: i + 1,
      type: "single" as const,
      stem: f.stem,
      options: c.options,
      correct_ids: [c.correct_id],
      explanation: f.explanation,
      topic_tag: slugify(f.topic),
      misconception_tag: slugify(f.misconceptionTag),
      difficulty: "medium" as const,
      bloom_level: f.bloom,
      is_four_tier: true,
      reason_options: c.reason_options,
      correct_reason_id: c.correct_reason_id,
      misconception_note: f.misconceptionNote,
      grounded: true,
    };
  });

  const testBank = TEST_BANK.map((t, i) => ({ pool: "testbank" as const, form: t.form, pair_key: slugify(t.pair), position: i + 1, ...questionRow(t.q, i + 3) }));

  return { modules, fourTier, testBank };
}

/** Every piece of student-facing text, for checks. */
export function allStudentText(): string[] {
  const out: string[] = [];
  const { modules, fourTier, testBank } = buildCourseRows();
  for (const m of modules) {
    out.push(m.title, m.summary, ...m.objectives);
    for (const u of m.units) {
      out.push(u.title, u.summary, ...u.objectives);
      for (const t of u.theory) {
        out.push(t.heading, t.body_md);
        const d = t.data;
        if (d.key_idea) out.push(d.key_idea);
        if (d.infographic) out.push(d.infographic.title, ...d.infographic.items.flatMap((i) => [i.label, i.detail]));
        if (d.check) out.push(d.check.question, d.check.explanation, ...d.check.options.map((o) => o.text));
      }
      for (const q of u.quiz) out.push(q.stem, q.explanation, ...q.options.map((o) => o.text));
      out.push(u.exercise.title, u.exercise.objective, ...Object.values(u.exercise.setup), ...u.exercise.targets.flatMap((t) => [t.parameter, t.target]), ...u.exercise.machine_steps, ...u.exercise.analysis_checklist);
    }
  }
  for (const f of fourTier) out.push(f.stem, f.explanation, f.misconception_note, ...f.options.map((o) => o.text), ...f.reason_options.map((o) => o.text));
  for (const t of testBank) out.push(t.stem, t.explanation, ...t.options.map((o) => o.text));
  return out;
}
