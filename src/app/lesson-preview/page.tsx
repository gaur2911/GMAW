import Link from "next/link";
import { LessonPager, type LessonItem } from "@/components/lesson/LessonPager";
import { ExerciseFlow } from "@/app/(student)/learn/[unitId]/exercise/ExerciseFlow";

export const metadata = { title: "Lesson preview" };

/**
 * A fixed SAMPLE lesson that shows how generated lessons look (colour-coded boxes, infographics,
 * tables, check-yourself questions, interactive diagrams). It reads nothing from the database and is
 * not course content: the real lessons are written by the AI from the knowledge base.
 */
const ITEMS: LessonItem[] = [
  {
    id: "s1", kind: "section", heading: "Two angles, two jobs",
    body_md: "The torch is held at two angles at once.\n\n| Angle | Tilts | Changes |\n|---|---|---|\n| Work angle | Sideways | How heat splits between the plates |\n| Travel angle | Along the weld | Penetration and bead shape |\n\nBoth are scored on the Analysis screen.",
    diagram_ids: ["work-travel-angle"],
    data: {
      key_idea: "Work angle is sideways. Travel angle is along the weld.",
      infographic: { kind: "comparison", title: "Push or drag", items: [{ label: "Push (forehand)", detail: "Torch points the way you travel. Flatter, wider bead." }, { label: "Drag (backhand)", detail: "Torch points back at the weld. Narrower, deeper bead." }] },
      check: { question: "Which angle is the sideways tilt of the torch?", options: [{ id: "a", text: "Work angle" }, { id: "b", text: "Travel angle" }, { id: "c", text: "Arc length" }], correct_id: "a", explanation: "The work angle is the sideways tilt. The travel angle is along the weld." },
    },
  },
  {
    id: "s2", kind: "section", heading: "Travel speed",
    body_md: "Speed controls how much heat each part of the joint gets.",
    diagram_ids: [],
    data: {
      key_idea: "Too slow piles up heat. Too fast leaves a thin, weak bead.",
      infographic: { kind: "range", title: "Travel speed", items: [{ label: "Too slow", detail: "Wide, heavy bead with too much heat." }, { label: "About right", detail: "Even bead with good fusion." }, { label: "Too fast", detail: "Thin bead and little penetration." }] },
      check: null,
    },
  },
  {
    id: "s3", kind: "section", heading: "Setting up a weld",
    body_md: "Work through the set-up in order.",
    diagram_ids: [],
    data: {
      key_idea: "Set up the same way every time.",
      infographic: { kind: "steps", title: "Set-up order", items: [{ label: "Fit the torch", detail: "Use the one the exercise names." }, { label: "Set voltage and wire speed", detail: "Use the control panel." }, { label: "Set gas flow", detail: "Check before you start." }, { label: "Press AR", detail: "Then begin the pass." }] },
      check: null,
    },
  },
  {
    id: "s4", kind: "section", heading: "Why defects happen",
    body_md: "Most defects trace back to a few causes.",
    diagram_ids: [],
    data: {
      key_idea: "Find the cause, then change one thing at a time.",
      infographic: { kind: "cause_effect", title: "Porosity", items: [{ label: "Draught near the joint", detail: "Blows the shielding gas away." }, { label: "Pool is exposed to air", detail: "Gas can dissolve in the metal." }, { label: "Holes in the bead", detail: "Trapped gas becomes porosity." }] },
      check: null,
    },
  },
  {
    id: "e1", kind: "worked_example", heading: "Reading a low score", body_md: "",
    diagram_ids: [],
    data: { scenario: "Your Analysis screen shows arc length as the lowest score, with an average above the range.", steps: ["Note which way the average missed the range.", "Recall that arc length is the gap from the wire end to the pool.", "Keep the torch closer and steadier on the next pass.", "Upload the new result and compare it with the last one."], takeaway: "Change one thing, then compare." },
  },
  {
    id: "m1", kind: "common_mistakes", heading: "Common mistakes", body_md: "",
    diagram_ids: [],
    data: { pairs: [{ mistake: "Changing the angle and the speed together.", fix: "Change one thing per attempt so you can see its effect." }, { mistake: "Moving the workpiece during the exercise.", fix: "Leave it fixed and save the exercise afterwards." }] },
  },
];

export default function LessonPreview() {
  return (
    <main id="main" className="mx-auto max-w-xl space-y-8 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Lesson preview (sample)</h1>
        <Link href="/" className="font-semibold text-primary underline">
          Home
        </Link>
      </div>
      <LessonPager
        unitTitle="Sample: Torch technique"
        objectives={["Name the work angle and the travel angle", "Describe push and drag", "Say what too fast and too slow look like"]}
        items={ITEMS}
        interactiveIds={["torch-angle-explorer", "transfer-mode-explorer"]}
      />
      <hr className="border-border" />
      <h2 className="text-xl font-bold">Exercise page (sample)</h2>
      <ExerciseFlow
        preview
        exercise={{
          id: "preview",
          objective: "Run one bead on a T joint and keep the torch angles steady.",
          setup: { joint: "T joint", position: "Flat", material: "Mild steel", thickness: "As shown on your machine's screen", filler: "Solid wire", gas: "As shown on your machine's screen", difficulty_level: "Level 1", number_of_passes: "1" },
          targets: [{ parameter: "Work angle", target: "Around the middle of the range shown on the machine" }, { parameter: "Travel speed", target: "Steady, as shown on your machine's screen" }],
          machineSteps: ["Fit the torch and choose the workpiece.", "Set voltage and wire speed on the control panel.", "Press AR and start the pass.", "Save the exercise when it finishes."],
          analysisChecklist: ["Total score", "Lowest technique score", "Any defect flags"],
        }}
        passingScore={90}
        attempts={0}
      />
    </main>
  );
}
