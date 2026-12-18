/**
 * Builds docs/Instructor_Review_Checklist.pdf: a read-through checklist for a welding instructor who
 * reviews the hand-written default course before students use it.
 *
 *   npm run course:checklist
 *
 * It is built from the course source files, so it always matches the course. Run it again after any edit.
 */
import fs from "node:fs";
import path from "node:path";
// @ts-expect-error the PDF kit is plain JavaScript without type declarations
import { newDoc, C, W, M } from "../docs/pdf-kit.mjs";
import { DEFAULT_MODULES, FOUR_TIER, TEST_BANK } from "../src/lib/course/default";
import { buildCourseRows } from "../src/lib/course/default/build";

const OUT = path.join(process.cwd(), "docs", "Instructor_Review_Checklist.pdf");

/** Plain text of a Markdown line (drops table bars, bold marks and list numbers). */
function plain(s: string): string {
  return s
    .replace(/\*\*/g, "")
    .replace(/^\s*[-*]\s+/, "")
    .replace(/^\s*\d+\.\s+/, "")
    .replace(/^\|\s*/, "")
    .replace(/\s*\|\s*$/, "")
    .split("|")
    .map((x) => x.trim())
    .filter(Boolean)
    .join(": ")
    .trim();
}

/** Statements that carry a number or a safety rule: these are the ones to check against the machine and the references. */
function claims(unit: (typeof DEFAULT_MODULES)[number]["units"][number]): string[] {
  const out: string[] = [];
  for (const s of unit.sections) {
    const lines = s.body.split("\n").filter((l) => l.trim() && !/^\|[-\s|]+\|$/.test(l.trim()));
    for (const l of lines) {
      const t = plain(l);
      if (!t || /^(No\.|Gas|Angle|Part|Term|Joint|Mode|Defect|Hazard|Situation|Blend|Part \|)/.test(t) && t.length < 12) continue;
      if (/\d/.test(t) && t.length > 18) out.push(t.length > 230 ? `${t.slice(0, 227)}...` : t);
    }
    if (s.info) for (const [label, detail] of s.info.items) if (/\d/.test(`${label} ${detail}`)) out.push(`${label}: ${detail}`);
  }
  return [...new Set(out)].slice(0, 16);
}

async function main() {
  const doc = await newDoc();
  const { pdf } = doc;
  const rows = buildCourseRows();

  // ------------------------------------------------------------------------------------------------
  // Cover and instructions
  // ------------------------------------------------------------------------------------------------
  doc.newPage();
  doc.h1("Instructor review checklist");
  doc.para("**Default GMAW course for the AT Weldsim.** Please read this before students use the course.", { size: 11, after: 8 });
  doc.para("The default course was written by hand from four reference documents (the machine manual, the machine SOP, the troubleshooting sheet and the GMAW procedure guide). The app's automatic fact-check could not be run, so your read-through is the check. It should take about two to three hours.", { after: 8 });
  doc.callout("You do not need to check every sentence. Concentrate on three things: numbers, safety statements, and the machine steps in the exercises.", "brand");
  doc.h2("How to use this checklist");
  doc.bullets([
    "Open the course on a phone or laptop (or read the lessons in the teacher area under Course Preview).",
    "For each unit, read the lesson, then go through the box of statements below. Tick each box if it is right, or write a correction next to it.",
    "Compare the **exercise steps** with how your own AT Weldsim actually behaves. Exercises are the part most likely to differ from your machine.",
    "Read the answer keys in Appendices A to C, including the pre-test and post-test items, which are used to measure learning for the research. A wrong key is the most harmful kind of mistake.",
    "Send your corrections to the person who maintains the app. They edit the source files and load the course again.",
  ]);
  doc.h2("What was and was not checked");
  doc.table({
    cols: [0.34, 0.66],
    head: ["Part of the course", "Status"],
    rows: [
      ["Lessons, quizzes, exercises", "Written only from the reference documents. **Not yet read by a welding instructor.**"],
      ["Numbers (gas flow, wire extension, thickness ranges and so on)", "Taken from the reference documents. Please confirm each one listed below."],
      ["Exercise setup values", "Mostly say \"as shown on your machine's screen\". They do not invent numbers."],
      ["Interactive diagrams", "**General teaching aids, not from the documents.** See section 2."],
      ["Administrator steps and passwords", "Left out on purpose. The lessons say to ask a teacher or technician."],
      ["Content rules", "A test checks answer keys, diagram names, emojis, passwords and source names. It cannot judge welding accuracy."],
    ],
  });

  // ------------------------------------------------------------------------------------------------
  // Per unit
  // ------------------------------------------------------------------------------------------------
  doc.newPage();
  doc.h1("1. Unit by unit");
  doc.para("For each unit: the lesson headings, the statements that carry numbers, the exercise to compare with your machine, and a sign-off row.", { after: 6 });

  for (const m of DEFAULT_MODULES) {
    doc.h2(`Module: ${m.title}`);
    for (const u of m.units) {
      doc.need(150);
      doc.para(`**${u.title}**`, { size: 11, after: 3 });
      doc.para(`Lesson sections: ${u.sections.map((s) => s.heading).join("; ")}.`, { size: 9, color: C.muted, after: 4 });
      const cl = claims(u);
      if (cl.length > 0) {
        doc.table({ cols: [0.07, 0.93], head: ["OK", "Statement with a number or a rule to confirm"], size: 8.2, rows: cl.map((c) => ["[   ]", c]) });
      }
      doc.table({
        cols: [0.07, 0.93],
        head: ["OK", `Exercise: ${u.exercise.title}. Compare with your machine.`],
        size: 8.2,
        rows: [
          ["[   ]", `Aim: ${u.exercise.objective}`],
          ...u.exercise.steps.map((s, i) => ["[   ]", `Step ${i + 1}: ${s}`]),
        ],
      });
      doc.table({
        cols: [0.25, 0.25, 0.25, 0.25],
        head: ["Lesson accurate", "Quiz keys correct", "Exercise matches machine", "Reviewer initials"],
        size: 8.4,
        rows: [["[   ]", "[   ]", "[   ]", ""]],
      });
    }
  }

  // ------------------------------------------------------------------------------------------------
  // Interactive diagrams
  // ------------------------------------------------------------------------------------------------
  doc.newPage();
  doc.h1("2. Interactive diagrams (not from the documents)");
  doc.para("The eight interactive diagrams give general guidance and are labelled \"Teaching aid\". Please check the statements they make, especially the cause and effect notes.", { after: 6 });
  doc.table({
    cols: [0.07, 0.28, 0.65],
    head: ["OK", "Diagram", "What to check"],
    size: 8.4,
    rows: [
      ["[   ]", "Control panel explorer", "The name and job of each numbered part (these follow the machine manual)."],
      ["[   ]", "Analysis screen explorer", "The descriptions of each area of the Analysis screen, and the made-up sample values."],
      ["[   ]", "GMAW process explorer", "The job of each part of the process."],
      ["[   ]", "Metal transfer explorer", "The comparison table of heat, spatter and typical use for the four modes."],
      ["[   ]", "Torch angle explorer", "The messages about push, drag and the work angle that change as the sliders move."],
      ["[   ]", "Parameter explorer", "The plain-language message for each slider setting. It is a teaching aid, not a physics model."],
      ["[   ]", "Defect diagnoser", "The causes and the checks listed for each defect."],
      ["[   ]", "Joint and position explorer", "The aiming notes for each joint and the watch-for notes for each position."],
    ],
  });

  // ------------------------------------------------------------------------------------------------
  // Appendix: answer keys
  // ------------------------------------------------------------------------------------------------
  doc.newPage();
  doc.h1("Appendix A. Quiz questions and answer keys");
  doc.para("Tick when the question and its key are right. For multiple-choice questions all correct answers are listed.", { after: 6 });
  for (const m of rows.modules) {
    for (const u of m.units) {
      doc.h2(u.title);
      doc.table({
        cols: [0.06, 0.5, 0.34, 0.1],
        head: ["No.", "Question", "Correct answer(s)", "OK"],
        size: 8,
        rows: u.quiz.map((q, i) => [
          String(i + 1),
          q.stem,
          q.options.filter((o) => q.correct_ids.includes(o.id)).map((o) => o.text).join("  |  "),
          "[   ]",
        ]),
      });
    }
  }

  doc.newPage();
  doc.h1("Appendix B. Four-tier misconception items");
  doc.para("Tier 1 is the answer, tier 3 is the reason. The app asks the student for confidence in tiers 2 and 4.", { after: 6 });
  doc.table({
    cols: [0.06, 0.12, 0.34, 0.2, 0.2, 0.08],
    head: ["No.", "Form", "Statement", "Correct answer", "Correct reason", "OK"],
    size: 7.8,
    rows: rows.fourTier.map((f, i) => [
      String(i + 1),
      `${f.form} (${f.pair_key})`,
      f.stem,
      f.options.filter((o) => f.correct_ids.includes(o.id)).map((o) => o.text).join(""),
      f.reason_options.filter((o) => o.id === f.correct_reason_id).map((o) => o.text).join(""),
      "[   ]",
    ]),
  });

  doc.h1("Appendix C. Pre-test and post-test bank");
  doc.para("Each idea appears once in form A and once in form B. The two should be equally hard.", { after: 6 });
  doc.table({
    cols: [0.06, 0.1, 0.46, 0.28, 0.1],
    head: ["No.", "Form", "Question", "Correct answer(s)", "OK"],
    size: 7.8,
    rows: rows.testBank.map((t, i) => [
      String(i + 1),
      `${t.form} (${t.pair_key})`,
      t.stem,
      t.options.filter((o) => t.correct_ids.includes(o.id)).map((o) => o.text).join("  |  "),
      "[   ]",
    ]),
  });

  // ------------------------------------------------------------------------------------------------
  // Footer and save
  // ------------------------------------------------------------------------------------------------
  const pages = pdf.getPages();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  pages.forEach((p: any, i: number) => {
    p.drawLine({ start: { x: M.l, y: 40 }, end: { x: M.l + W, y: 40 }, thickness: 0.5, color: C.line });
    p.drawText("GMAW Learning Lab  |  Instructor review checklist", { x: M.l, y: 28, size: 8, font: doc.f.reg, color: C.muted });
    const label = `Page ${i + 1} of ${pages.length}`;
    p.drawText(label, { x: M.l + W - doc.f.reg.widthOfTextAtSize(label, 8), y: 28, size: 8, font: doc.f.reg, color: C.muted });
  });
  pdf.setTitle("GMAW Learning Lab: Instructor review checklist");
  pdf.setAuthor("GMAW Learning Lab project");
  fs.writeFileSync(OUT, await pdf.save());
  console.log(`Wrote ${OUT} (${pages.length} pages)`);

}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
