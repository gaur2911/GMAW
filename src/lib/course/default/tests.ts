import { q, type FourTierDef, type TestItemDef } from "./types";

/**
 * Misconception items (four-tier) and the pre/post test bank for the default course.
 * Every item has a parallel item in the other form (A and B) so the pre-test and post-test
 * measure the same ideas with different wording.
 */

const TF = ["True", "False"];

// ---------------------------------------------------------------------------------------------
// Four-tier misconception items: answer, confidence, reason, confidence in the reason.
// The loader collects the confidence tiers in the app. Here we write tiers 1 and 3.
// ---------------------------------------------------------------------------------------------
export const FOUR_TIER: FourTierDef[] = [
  {
    pair: "ctwd-vs-arc", form: "A",
    stem: "A student says: \"Arc length and contact tip to work distance are the same thing.\" Is the student right?",
    right: "No, they are different things", wrong: ["Yes, they are the same thing"],
    reasonRight: "Contact tip to work distance starts at the contact tip, while arc length is only the gap between the wire end and the weld pool",
    reasonWrong: ["Both are measured from the nozzle to the work", "Both are measured from the helmet to the work"],
    topic: "ctwd", misconceptionTag: "ctwd-vs-arc", misconceptionNote: "Mixing up arc length with contact tip to work distance.",
    explanation: "CTWD is longer than the arc length, because it includes the wire that sticks out of the contact tip.", bloom: "understand",
  },
  {
    pair: "ctwd-vs-arc", form: "B",
    stem: "The distance from the end of the contact tip to the workpiece is the arc length.",
    right: "False: that distance is the contact tip to work distance", wrong: ["True: that distance is the arc length"],
    reasonRight: "The arc length is only the gap between the end of the wire and the weld pool, so the distance from the contact tip is larger",
    reasonWrong: ["The contact tip and the wire end are at the same place", "The arc length always includes the nozzle"],
    topic: "ctwd", misconceptionTag: "ctwd-vs-arc", misconceptionNote: "Mixing up arc length with contact tip to work distance.",
    explanation: "Measured from the contact tip, the distance is the CTWD. Arc length starts at the wire end.", bloom: "understand",
  },
  {
    pair: "work-vs-travel", form: "A",
    stem: "Tilting the torch sideways, across the joint, changes the travel angle.",
    right: "False: it changes the work angle", wrong: ["True: it changes the travel angle"],
    reasonRight: "The travel angle is the tilt along the direction of travel, and the sideways tilt is the work angle",
    reasonWrong: ["Travel angle means any tilt of the torch", "The work angle is measured along the weld line"],
    topic: "torch-angles", misconceptionTag: "work-vs-travel", misconceptionNote: "Confusing the work angle with the travel angle.",
    explanation: "Sideways is the work angle. Forward or back along the weld is the travel angle.", bloom: "understand",
  },
  {
    pair: "work-vs-travel", form: "B",
    stem: "Leaning the torch forward or backward along the weld line changes the work angle.",
    right: "False: it changes the travel angle", wrong: ["True: it changes the work angle"],
    reasonRight: "The travel angle is the tilt along the direction of travel, while the work angle is the sideways tilt across the joint",
    reasonWrong: ["The work angle is the tilt along the direction of travel", "There is only one angle on a torch"],
    topic: "torch-angles", misconceptionTag: "work-vs-travel", misconceptionNote: "Confusing the work angle with the travel angle.",
    explanation: "Forward and back along the weld is the travel angle, and sideways is the work angle.", bloom: "understand",
  },
  {
    pair: "ctwd-current", form: "A",
    stem: "On a constant voltage machine, holding the torch farther from the work, with a longer wire extension, makes the current in the arc rise.",
    right: "False: the current goes down", wrong: ["True: the current goes up"],
    reasonRight: "A longer extension adds resistance in the wire, so less current flows",
    reasonWrong: ["A longer extension adds voltage to the circuit", "The extension has nothing to do with the current"],
    topic: "ctwd", misconceptionTag: "ctwd-current", misconceptionNote: "Thinking a longer extension raises the current.",
    explanation: "Longer extension means more resistance and less current, so penetration changes along the weld.", bloom: "analyse",
  },
  {
    pair: "ctwd-current", form: "B",
    stem: "If the torch drifts closer to the work and the extension gets shorter, the current in the arc goes down.",
    right: "False: the current goes up", wrong: ["True: the current goes down"],
    reasonRight: "Less wire in the circuit means less resistance, so more current flows",
    reasonWrong: ["A shorter extension makes the wire thinner", "The current is fixed by the gas flow"],
    topic: "ctwd", misconceptionTag: "ctwd-current", misconceptionNote: "Thinking a shorter extension lowers the current.",
    explanation: "A shorter extension lowers the resistance, so the current rises.", bloom: "analyse",
  },
  {
    pair: "travel-speed", form: "A",
    stem: "Moving as fast as possible along the joint always gives a better, cleaner weld.",
    right: "False", wrong: ["True"],
    reasonRight: "At higher travel speeds the weld tends to have less penetration, more spatter and more undercut",
    reasonWrong: ["Faster travel always puts more heat into the joint", "The speed score rewards the fastest pass"],
    topic: "travel-speed", misconceptionTag: "faster-is-better", misconceptionNote: "Thinking a faster pass is a better pass.",
    explanation: "A steady speed that matches the guide gives the best result. Higher speeds bring more spatter and undercut.", bloom: "understand",
  },
  {
    pair: "travel-speed", form: "B",
    stem: "To get the best travel speed score on the Analysis screen, you should travel as quickly as you can.",
    right: "False: keep pace with the two speed arrows", wrong: ["True: the fastest pass scores highest"],
    reasonRight: "The best result is a steady pace that matches the speed shown by the guide arrows",
    reasonWrong: ["Faster passes put more metal in the weld", "Travel speed is not scored"],
    topic: "travel-speed", misconceptionTag: "faster-is-better", misconceptionNote: "Thinking a faster pass is a better pass.",
    explanation: "Move forward at the same time as the speed guides do.", bloom: "apply",
  },
  {
    pair: "spray-position", form: "A",
    stem: "Axial spray transfer is the best choice for an overhead weld because it has the highest heat.",
    right: "False", wrong: ["True"],
    reasonRight: "The very fluid pool of spray transfer restricts it to the flat and horizontal positions",
    reasonWrong: ["Higher heat makes the pool stiffer, which helps overhead", "Spray transfer uses no shielding gas"],
    topic: "transfer-modes", misconceptionTag: "spray-everywhere", misconceptionNote: "Thinking high-energy spray transfer suits every position.",
    explanation: "Spray gives a hot, fluid pool, so it is for flat and horizontal welding. Low-heat modes suit overhead work.", bloom: "analyse",
  },
  {
    pair: "spray-position", form: "B",
    stem: "Because it is a high-energy mode, axial spray transfer can be used in every welding position.",
    right: "False", wrong: ["True"],
    reasonRight: "The high puddle fluidity limits axial spray to the flat and horizontal positions",
    reasonWrong: ["High energy gives the pool more surface tension", "Position has no effect on the pool"],
    topic: "transfer-modes", misconceptionTag: "spray-everywhere", misconceptionNote: "Thinking high-energy spray transfer suits every position.",
    explanation: "Axial spray is for flat and horizontal positions only.", bloom: "analyse",
  },
  {
    pair: "moving-workpiece", form: "A",
    stem: "If you cannot see the joint well while an exercise is running, you should move the workpiece to a better angle.",
    right: "False: leave it where it is and look at it after the weld", wrong: ["True: move it to a better angle"],
    reasonRight: "Moving the workpiece during the exercise disturbs the augmentation",
    reasonWrong: ["The workpiece is fixed to the helmet", "The simulator does not use cameras"],
    topic: "simulator-sop", misconceptionTag: "moving-workpiece", misconceptionNote: "Thinking the workpiece can be moved during an exercise.",
    explanation: "The SOP says not to change the position of the workpiece during an exercise. It can be moved after the welding.", bloom: "apply",
  },
  {
    pair: "moving-workpiece", form: "B",
    stem: "It is fine to turn the workpiece partway through a pass if the weld is going wrong.",
    right: "False", wrong: ["True"],
    reasonRight: "Changing the position of the workpiece during an exercise hampers the augmentation",
    reasonWrong: ["Turning the workpiece makes the camera reset itself", "The result is only saved if the workpiece is turned"],
    topic: "simulator-sop", misconceptionTag: "moving-workpiece", misconceptionNote: "Thinking the workpiece can be moved during an exercise.",
    explanation: "Leave the workpiece still until the welding is finished.", bloom: "apply",
  },
];

// ---------------------------------------------------------------------------------------------
// Test bank: 12 parallel pairs for the pre-test and post-test (form A and form B).
// ---------------------------------------------------------------------------------------------
const item = (pair: string, form: "A" | "B", item: ReturnType<typeof q>): TestItemDef => ({ pair, form, q: item });

export const TEST_BANK: TestItemDef[] = [
  // 1. Save the exercise
  item("sop-save", "A", q("When should an exercise be saved so its result can be evaluated later?", "After you finish it", ["Before you start it", "Never", "Only if you pass"], "Saving after the exercise keeps the result available.", "simulator-sop", "remember", "easy")),
  item("sop-save", "B", q("What is the right time to save a welding exercise?", "Once it is finished", ["Before the first pass", "Only when the score is high", "The simulator never saves"], "Always save after conducting an exercise.", "simulator-sop", "remember", "easy")),
  // 2. Surroundings
  item("sop-surroundings", "A", q("Which conditions should you avoid? Choose all that apply.", ["Dust in the room", "Strong light shining from the opposite direction"], ["A room within the normal temperature range", "A properly earthed socket"], "Dust and strong opposite light upset the simulator.", "simulator-sop", "understand", "medium")),
  item("sop-surroundings", "B", q("Which of these are NOT suitable for using the simulator? Choose all that apply.", ["A dusty, hot room", "Facing a bright window so strong light comes from the opposite direction"], ["A clean room within +10 to +40 degrees Celsius", "A dry area with an earthed plug"], "The SOP says not to use the simulator in dusty and high temperature surroundings or facing excessive opposite light.", "simulator-sop", "understand", "medium")),
  // 3. AR button
  item("panel-ar", "A", q("What does the AR button do?", "Activates augmented reality", ["Switches the machine off", "Saves the result", "Changes the language"], "The AR button activates augmented reality.", "control-panel", "remember", "easy")),
  item("panel-ar", "B", q("Pressing the AR button does what?", "Starts augmented reality", ["Raises the volume", "Changes the polarity", "Cuts the wire"], "AR activates the augmented reality simulation.", "control-panel", "remember", "easy")),
  // 4. Definition of GMAW
  item("gmaw-definition", "A", q("In GMAW, what protects the molten weld pool from the air?", "An externally supplied shielding gas", ["The flux coating on the wire", "The helmet", "The workpiece"], "GMAW uses an externally supplied shielding gas.", "process", "remember", "easy")),
  item("gmaw-definition", "B", q("Which statement describes GMAW?", "An arc between a continuously fed wire and the work, with the pool protected by an outside gas", ["An arc between a hand-held flux-coated rod and the work", "A process that needs no electrical current", "A process that uses no filler metal"], "GMAW is an arc welding process with a continuously fed electrode and external shielding gas.", "process", "remember", "easy")),
  // 5. Inert gas
  item("gas-inert", "A", q("Which of these is an inert shielding gas?", "Argon", ["Carbon dioxide", "Oxygen", "Hydrogen"], "Argon and helium are inert.", "shielding-gas", "remember", "easy")),
  item("gas-inert", "B", q("Which pair of gases is inert?", "Argon and helium", ["Carbon dioxide and oxygen", "Oxygen and hydrogen", "Carbon dioxide and helium"], "Argon and helium do not react with the molten pool.", "shielding-gas", "remember", "easy")),
  // 6. Short-circuit transfer
  item("transfer-short", "A", q("Which transfer mode has the lowest heat input and suits thin sheet?", "Short-circuit transfer", ["Axial spray transfer", "Globular transfer", "Pulsed spray at its highest setting"], "Short-circuit transfer is the low heat mode.", "transfer-modes", "understand", "medium")),
  item("transfer-short", "B", q("For thin sheet metal, which mode of metal transfer is usually chosen?", "Short-circuit transfer", ["Axial spray transfer", "Globular transfer", "No mode works on thin metal"], "The low heat input of short-circuit transfer is ideal for sheet metal.", "transfer-modes", "understand", "medium")),
  // 7. Work angle
  item("work-angle", "A", q("The sideways tilt of the torch across the joint is called the:", "Work angle", ["Travel angle", "Arc length", "Aim"], "The work angle is the sideways tilt.", "torch-angles", "remember", "easy")),
  item("work-angle", "B", q("Which angle describes how the torch is tilted across the joint, between the two plates?", "The work angle", ["The travel angle", "The polarity", "The gas flow"], "Work angle describes the sideways tilt.", "torch-angles", "remember", "easy")),
  // 8. CTWD
  item("ctwd-measure", "A", q("Contact tip to work distance is measured from:", "The end of the contact tip to the workpiece", ["The wire end to the pool", "The nozzle edge to the ceiling", "The helmet to the torch"], "CTWD runs from the contact tip to the work.", "ctwd", "remember", "medium")),
  item("ctwd-measure", "B", q("Which distance runs from the contact tip to the workpiece?", "Contact tip to work distance", ["Arc length", "Gas flow", "Pass length"], "That distance is the CTWD.", "ctwd", "remember", "medium")),
  // 9. Travel speed
  item("travel-effects", "A", q("What often happens at higher travel speeds? Choose all that apply.", ["More spatter", "Less penetration"], ["A deeper, wider bead", "Better wetting at the toes"], "Higher speeds tend to cause more spatter, less penetration and more undercut.", "travel-speed", "understand", "medium")),
  item("travel-effects", "B", q("A student speeds up a lot to finish quickly. Which results are likely? Choose all that apply.", ["Less penetration", "More undercut"], ["Deeper penetration", "A smoother bead with no spatter"], "Higher travel speeds bring less penetration, more spatter and more undercut.", "travel-speed", "apply", "medium")),
  // 10. Settings and polarity
  item("settings-polarity", "A", q("When must you set the polarity on the AT Weldsim?", "Before you start the weld bead", ["Halfway through the bead", "After saving", "It cannot be set"], "Polarity changed during the exercise has no effect.", "settings", "apply", "easy")),
  item("settings-polarity", "B", q("A student changes the polarity in the middle of a bead. What happens?", "It has no effect, because it must be set before the bead", ["The arc becomes stronger", "The exercise is saved automatically", "The gas flow doubles"], "Polarity must be set before starting the weld bead.", "settings", "apply", "easy")),
  // 11. Porosity
  item("defect-porosity", "A", q("Which defect consists of small round holes in the weld, made by trapped gas?", "Porosity", ["Spatter", "Undercut", "Lack of fusion"], "Porosity is made of gas holes in the weld metal.", "defects", "remember", "easy")),
  item("defect-porosity", "B", q("Small pits in the weld caused by trapped gas are called:", "Porosity", ["Spatter", "Inclusion", "Undercut"], "Porosity is gas trapped as the weld freezes.", "defects", "remember", "easy")),
  // 12. Spray positions
  item("spray-flat", "A", q("In which positions is axial spray transfer used?", "Flat and horizontal", ["All positions including overhead", "Overhead only", "Vertical only"], "The fluid pool restricts axial spray to flat and horizontal positions.", "transfer-modes", "understand", "medium")),
  item("spray-flat", "B", q("Why is axial spray transfer not used for overhead welding?", "The pool is too fluid", ["The wire cannot be fed upward", "It needs no shielding gas", "It never makes an arc"], "High puddle fluidity limits spray to the flat and horizontal positions.", "transfer-modes", "understand", "medium")),
];

export { TF };
