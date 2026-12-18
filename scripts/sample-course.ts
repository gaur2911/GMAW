/**
 * A tiny HAND-WRITTEN sample course, for trying the app without calling the AI model
 * (for example to test the screens, quizzes, tests and uploads on a fresh install).
 *
 * It is NOT generated from the knowledge base and is not a teaching resource. The real course is
 * always generated automatically from the teacher's documents and replaces this one.
 * Install it with:  npm run seed -- --sample-course
 */
import { admin } from "../src/lib/supabase/admin";

type Opt = { id: string; text: string };
const opts = (...t: string[]): Opt[] => t.map((text, i) => ({ id: "abcdef"[i], text }));

interface Q {
  stem: string;
  options: string[];
  correct: string[];
  explanation: string;
  topic: string;
  bloom?: string;
}

const UNITS = [
  {
    slug: "sample-safety-and-setup",
    title: "Sample: Safety and set-up",
    summary: "Sample unit about working safely and setting up the simulator.",
    objectives: ["Follow the safety checklist before an exercise", "Know what the front panel buttons are for"],
    theory: [
      { heading: "Before you start", body: "Fit the correct torch, choose the workpiece and torch the exercise asks for, and place the joint in the correct position. Set the helmet light and make sure the surroundings suit augmentation before you press the AR button." },
      { heading: "During the exercise", body: "Never switch the simulator off while an exercise is running, and do not move the workpiece. Save the exercise afterwards so the result is available." },
    ],
    questions: [
      { stem: "When should you save an exercise?", options: ["After you finish it", "Before you start it", "Never", "Only if you pass"], correct: ["a"], explanation: "Saving afterwards keeps the result available for evaluation.", topic: "simulator-safety" },
      { stem: "What should you NOT do while an exercise is running?", options: ["Switch the simulator off", "Look at the screen", "Hold the torch", "Wear the helmet"], correct: ["a"], explanation: "Switching off during an exercise loses the exercise and can upset the augmentation.", topic: "simulator-safety" },
      { stem: "Which of these help augmentation work properly? Choose all that apply.", options: ["No strong light from the opposite direction", "A dusty room", "The helmet light set correctly", "Moving the workpiece during the weld"], correct: ["a", "c"], explanation: "Good lighting helps the cameras track. Dust and moving the workpiece hurt tracking.", topic: "simulator-safety" },
      { stem: "What does the AR button do?", options: ["Activates augmented reality", "Changes the language", "Switches the machine off", "Saves the result"], correct: ["a"], explanation: "The AR button activates augmented reality.", topic: "front-panel" },
      { stem: "Which button confirms a choice in the menus?", options: ["OK", "Cancel", "Zoom", "Volume"], correct: ["a"], explanation: "OK confirms a choice. Cancel goes back.", topic: "front-panel" },
      { stem: "Why must the workpiece be in the correct welding position?", options: ["The exercise is set up for that position", "It makes the helmet lighter", "It saves power", "It is not important"], correct: ["a"], explanation: "The exercise expects the joint in the position it names.", topic: "simulator-safety" },
    ] as Q[],
  },
  {
    slug: "sample-technique-basics",
    title: "Sample: Technique basics",
    summary: "Sample unit about the torch angles and distance.",
    objectives: ["Name the work angle and the travel angle", "Explain contact tip to work distance"],
    theory: [
      { heading: "Angles", body: "The work angle is the sideways tilt of the torch. The travel angle is the tilt of the torch along the direction of travel." },
      { heading: "Distance", body: "Contact tip to work distance is measured from the end of the contact tip to the work. Arc length is only the gap between the wire end and the weld pool." },
    ],
    questions: [
      { stem: "The tilt of the torch along the direction of travel is called the:", options: ["Travel angle", "Work angle", "Arc length", "Aim"], correct: ["a"], explanation: "Travel angle is measured along the weld direction.", topic: "torch-angles" },
      { stem: "The sideways tilt of the torch is called the:", options: ["Work angle", "Travel angle", "Polarity", "Gas flow"], correct: ["a"], explanation: "Work angle is the sideways tilt.", topic: "torch-angles" },
      { stem: "Contact tip to work distance is measured from the:", options: ["End of the contact tip to the work", "Nozzle edge to the ceiling", "Wire end to the pool", "Helmet to the torch"], correct: ["a"], explanation: "CTWD runs from the contact tip to the work. Arc length is shorter.", topic: "ctwd-arc-length" },
      { stem: "Arc length is the gap between:", options: ["The wire end and the weld pool", "The contact tip and the work", "The nozzle and the gas bottle", "The torch and the helmet"], correct: ["a"], explanation: "Arc length is only the gap from the wire end to the pool.", topic: "ctwd-arc-length" },
      { stem: "Which are technique parameters scored on the Analysis screen? Choose all that apply.", options: ["Work angle", "Travel speed", "Helmet colour", "Aim"], correct: ["a", "b", "d"], explanation: "Work angle, travel angle, arc length, travel speed and aim are scored.", topic: "analysis-screen" },
      { stem: "Which score tells you how steady your travel speed was?", options: ["Travel speed score", "Aim score", "Amperage score", "Bend test"], correct: ["a"], explanation: "Each technique parameter has its own score.", topic: "analysis-screen" },
    ] as Q[],
  },
];

const PAIRS: { key: string; a: Q; b: Q; four?: { reasons: string[]; correctReason: string; note: string } }[] = [
  { key: "save-after", a: UNITS[0].questions[0], b: { stem: "At what point should the exercise be saved so its result can be evaluated later?", options: ["Once it is finished", "Before it begins", "Never", "Only after passing"], correct: ["a"], explanation: "Saving after the exercise keeps the result.", topic: "simulator-safety" } },
  { key: "ar-button", a: UNITS[0].questions[3], b: { stem: "Pressing the AR button does what?", options: ["Starts augmented reality", "Turns the machine off", "Changes units", "Saves the result"], correct: ["a"], explanation: "It activates augmented reality.", topic: "front-panel" } },
  { key: "travel-angle", a: UNITS[1].questions[0], b: { stem: "Tilting the torch forward or backward along the weld changes the:", options: ["Travel angle", "Work angle", "Aim", "Polarity"], correct: ["a"], explanation: "Travel angle is the tilt along the weld direction.", topic: "torch-angles" } },
  { key: "ctwd", a: UNITS[1].questions[2], b: { stem: "Which distance runs from the contact tip to the workpiece?", options: ["Contact tip to work distance", "Arc length", "Gas flow", "Pass length"], correct: ["a"], explanation: "That is CTWD.", topic: "ctwd-arc-length" } },
  { key: "arc", a: UNITS[1].questions[3], b: { stem: "The gap between the end of the wire and the weld pool is the:", options: ["Arc length", "Contact tip to work distance", "Work angle", "Travel speed"], correct: ["a"], explanation: "Arc length is only that gap.", topic: "ctwd-arc-length" } },
  { key: "lighting", a: UNITS[0].questions[2], b: { stem: "Which conditions suit augmentation? Choose all that apply.", options: ["The helmet light is set", "Dust in the room", "No strong opposing light", "Moving the workpiece mid-weld"], correct: ["a", "c"], explanation: "Good light helps tracking.", topic: "simulator-safety" } },
];

const FOUR_TIER = [
  { key: "ctwd-vs-arc", stem: "A student says: 'Arc length and contact tip to work distance are the same thing.' Is this right?", options: ["No, they are different", "Yes, they are the same"], correct: "a", reasons: ["Arc length is only the gap from the wire end to the pool, while CTWD starts at the contact tip", "Both are measured from the nozzle", "Both are measured from the helmet"], correctReason: "a", note: "Mixing up arc length with contact tip to work distance." },
  { key: "work-vs-travel", stem: "Tilting the torch sideways changes the travel angle.", options: ["False: it changes the work angle", "True"], correct: "a", reasons: ["Travel angle is the tilt along the direction of travel", "Travel angle is any tilt", "Work angle is along the weld"], correctReason: "a", note: "Confusing the work angle with the travel angle." },
  { key: "save-before", stem: "You should save the exercise before you start welding.", options: ["False: save after the exercise", "True"], correct: "a", reasons: ["The result exists only after the exercise is finished", "Saving first protects the helmet", "The machine saves nothing"], correctReason: "a", note: "Thinking an exercise is saved before it is done." },
];

export async function insertSampleCourse(): Promise<string> {
  const db = admin();
  await db.from("course_versions").update({ is_active: false, status: "superseded" }).eq("is_active", true);
  const { data: ver } = await db.rpc("next_course_version");
  const { data: version, error } = await db
    .from("course_versions")
    .insert({ version: ver as number, status: "ready", is_active: true, finished_at: new Date().toISOString(), model: "sample", notes: "Hand-written SAMPLE course for testing. Not generated from the knowledge base." })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  const versionId = version.id as string;

  const { data: mod } = await db.from("modules").insert({ course_version_id: versionId, slug: "sample-module", position: 1, title: "Sample module", summary: "A tiny sample module.", objectives: [], interactive_ids: ["control-panel-explorer", "torch-angle-explorer"] }).select("id").single();

  for (const [i, u] of UNITS.entries()) {
    const { data: unit } = await db.from("units").insert({ module_id: mod!.id, course_version_id: versionId, slug: u.slug, position: i + 1, title: u.title, summary: u.summary, objectives: u.objectives, kb_queries: [] }).select("id").single();
    await db.from("theory_items").insert(
      [
        ...u.theory.map((t, k) => ({
          unit_id: unit!.id, position: k + 1, kind: "section", heading: t.heading, body_md: t.body,
          diagram_ids: k === 0 && i === 1 ? ["work-travel-angle"] : k === 1 && i === 1 ? ["ctwd-arc-length"] : i === 0 && k === 0 ? ["control-panel"] : [],
          data: {
            key_idea: k === 0 ? (i === 0 ? "Do the checklist every time, before you press the AR button." : "Work angle is sideways, travel angle is along the weld.") : (i === 0 ? "Never switch off or move the workpiece during an exercise." : "CTWD starts at the contact tip. Arc length starts at the wire end."),
            infographic: i === 1 && k === 0
              ? { kind: "comparison", title: "Two angles, two directions", items: [{ label: "Work angle", detail: "Sideways tilt of the torch." }, { label: "Travel angle", detail: "Tilt along the direction of travel." }] }
              : i === 0 && k === 0
                ? { kind: "checklist", title: "Before you press AR", items: [{ label: "Correct torch fitted", detail: "The exercise names it." }, { label: "Helmet light set", detail: "Helps the cameras track." }, { label: "Joint in the right position", detail: "The exercise expects it." }] }
                : null,
            check: { question: i === 0 ? "When do you save the exercise?" : "Which angle is the sideways tilt?", options: i === 0 ? [{ id: "a", text: "After you finish it" }, { id: "b", text: "Before you start" }, { id: "c", text: "Never" }] : [{ id: "a", text: "Work angle" }, { id: "b", text: "Travel angle" }, { id: "c", text: "Arc length" }], correct_id: "a", explanation: i === 0 ? "Saving afterwards keeps the result." : "The work angle is the sideways tilt." },
          },
          grounded: true,
        })),
        { unit_id: unit!.id, position: 9, kind: "worked_example", heading: "Worked example", body_md: "A student starts an exercise.", diagram_ids: [], data: { scenario: "You are about to start a T-joint exercise and notice the room is very bright behind you.", steps: ["Stop before pressing AR.", "Reduce the strong light from behind.", "Check the helmet light setting.", "Begin the exercise."], takeaway: "Fix the surroundings first, then start." }, grounded: true },
        { unit_id: unit!.id, position: 10, kind: "common_mistakes", heading: "Common mistakes", body_md: "- Mixing up two similar terms\n- Rushing the set-up", diagram_ids: [], data: { pairs: [{ mistake: "Mixing up two similar terms", fix: "Say each one aloud with its definition." }, { mistake: "Rushing the set-up", fix: "Tick every checklist item before you begin." }] }, grounded: true },
      ],
    );
    const { data: quiz } = await db.from("quizzes").insert({ unit_id: unit!.id, title: `${u.title} quiz` }).select("id").single();
    await db.from("quiz_questions").insert(
      u.questions.map((q, k) => ({
        course_version_id: versionId, quiz_id: quiz!.id, unit_id: unit!.id, pool: "unit", position: k + 1,
        type: q.correct.length > 1 ? "multiple" : "single", stem: q.stem, options: opts(...q.options), correct_ids: q.correct,
        explanation: q.explanation, topic_tag: q.topic, difficulty: "easy", bloom_level: "remember", grounded: true,
      })),
    );
    await db.from("exercises").insert({
      unit_id: unit!.id,
      title: `Sample exercise ${i + 1}`,
      objective: "Do one pass on the AT Weldsim and watch the scores on the Analysis screen.",
      setup: { joint: "As shown on your machine's screen", position: "As shown on your machine's screen", material: "As shown on your machine's screen", thickness: "As shown on your machine's screen", filler: "As shown on your machine's screen", gas: "As shown on your machine's screen", difficulty_level: "Beginner", number_of_passes: "1" },
      targets: [{ parameter: "Work angle", target: "As shown on your machine's screen" }, { parameter: "Travel speed", target: "As shown on your machine's screen" }],
      machine_steps: ["Select the exercise on the machine.", "Check the torch and workpiece match the exercise.", "Press the AR button when the set-up is ready."],
      analysis_checklist: ["Look at the total score.", "Find the lowest technique score."],
      grounded: true,
    });
  }

  // Test bank (form A and B) and four-tier items
  const toRow = (q: Q, form: "A" | "B", pair: string, pos: number) => ({
    course_version_id: versionId, pool: "testbank", form, pair_key: pair, position: pos,
    type: q.correct.length > 1 ? "multiple" : "single", stem: q.stem, options: opts(...q.options), correct_ids: q.correct,
    explanation: q.explanation, topic_tag: q.topic, difficulty: "easy", bloom_level: "remember", grounded: true,
  });
  await db.from("quiz_questions").insert(PAIRS.flatMap((p, i) => [toRow(p.a, "A", p.key, i * 2 + 1), toRow(p.b, "B", p.key, i * 2 + 2)]));
  await db.from("quiz_questions").insert(
    FOUR_TIER.flatMap((f, i) =>
      (["A", "B"] as const).map((form, j) => ({
        course_version_id: versionId, pool: "misconception", form, pair_key: f.key, position: i * 2 + j + 1, type: "single",
        stem: form === "A" ? f.stem : f.stem.replace(/^A student says: /, "Someone claims: "),
        options: opts(...f.options), correct_ids: [f.correct], explanation: f.reasons[0], topic_tag: f.key, misconception_tag: f.key,
        difficulty: "medium", bloom_level: "understand", is_four_tier: true, reason_options: opts(...f.reasons), correct_reason_id: f.correctReason,
        misconception_note: f.note, grounded: true,
      })),
    ),
  );
  return versionId;
}
