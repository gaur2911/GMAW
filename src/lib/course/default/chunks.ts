import type { ExerciseDef, ModuleDef, SectionDef, UnitDef } from "./types";
import { chunkPages, estimateTokens } from "@/lib/ingest/chunk";
import { redactCredentials } from "@/lib/ingest/redact";

/**
 * Turns the hand-written default course into search chunks, so the tutor can answer from the same
 * lessons the students read.
 *
 * What goes in: unit overview, every lesson section (text, tables, key idea, infographic), the worked
 * example, the common mistakes and the machine exercise brief.
 * What stays OUT on purpose: quiz questions and answers, check-yourself questions, the pre/post test
 * bank and the four-tier items. The tutor must not be able to read test answers out of its own sources.
 *
 * Each chunk is one lesson part (usually 150 to 600 tokens). Longer parts are split with the normal chunker.
 */

export interface CourseChunk {
  index: number;
  content: string;
  sectionTitle: string;
  tokenEstimate: number;
  adminOnly: boolean;
}

const MAX_TOKENS = 800;

const humanize = (key: string) => key.replace(/_/g, " ");

function sectionText(s: SectionDef): string {
  const lines = [s.body.trim(), "", `Key idea: ${s.key.trim()}`];
  if (s.info) {
    lines.push("", s.info.title);
    for (const [label, detail] of s.info.items) lines.push(`- ${label}: ${detail}`);
  }
  return lines.join("\n");
}

function exerciseText(e: ExerciseDef): string {
  const setup = Object.entries(e.setup).map(([k, v]) => `- ${humanize(k)}: ${v}`);
  return [
    `Machine exercise: ${e.title}`,
    e.objective,
    "",
    "Set up on the AT Weldsim:",
    ...setup,
    "",
    "Targets (read the exact values on your machine's screen):",
    ...e.targets.map(([p, t]) => `- ${p}: ${t}`),
    "",
    "Steps:",
    ...e.steps.map((st, i) => `${i + 1}. ${st}`),
    "",
    "Check before you start:",
    ...e.checklist.map((c) => `- ${c}`),
  ].join("\n");
}

function unitParts(m: ModuleDef, u: UnitDef): { title: string; text: string }[] {
  const base = `${m.title} / ${u.title}`;
  const parts: { title: string; text: string }[] = [
    {
      title: `${base}: overview`,
      text: [u.summary, "", "In this unit you learn to:", ...u.objectives.map((o) => `- ${o}`)].join("\n"),
    },
  ];
  for (const s of u.sections) parts.push({ title: `${base}: ${s.heading}`, text: sectionText(s) });
  parts.push({
    title: `${base}: ${u.example.heading}`,
    text: [u.example.scenario, "", ...u.example.steps.map((st, i) => `${i + 1}. ${st}`), "", `Takeaway: ${u.example.takeaway}`].join("\n"),
  });
  parts.push({
    title: `${base}: common mistakes`,
    text: u.mistakes.map(([mistake, fix]) => `Mistake: ${mistake}\nFix: ${fix}`).join("\n\n"),
  });
  parts.push({ title: `${base}: machine exercise`, text: exerciseText(u.exercise) });
  return parts;
}

export function courseToChunks(modules: ModuleDef[]): CourseChunk[] {
  const out: CourseChunk[] = [];
  for (const m of modules) {
    for (const u of m.units) {
      for (const part of unitParts(m, u)) {
        const cleaned = redactCredentials(part.text).text.trim();
        const pieces =
          estimateTokens(cleaned) > MAX_TOKENS
            ? chunkPages([{ page: null, text: cleaned }]).map((c) => c.content)
            : [cleaned];
        for (const piece of pieces) {
          out.push({
            index: out.length,
            content: `${part.title}\n${piece}`,
            sectionTitle: part.title,
            tokenEstimate: estimateTokens(piece),
            // The lessons were written to leave out administrator-only steps (tests check this), and the raw-manual
            // heuristic wrongly hides student steps such as the light calibration, so nothing is flagged here.
            adminOnly: false,
          });
        }
      }
    }
  }
  return out;
}
