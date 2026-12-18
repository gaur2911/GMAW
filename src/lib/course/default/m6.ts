import { q, AS_SHOWN, FOLLOW_EXERCISE, type ModuleDef } from "./types";

/** Module 6: Defects, troubleshooting, joints and positions. */
export const MODULE_6: ModuleDef = {
  slug: "defects-joints-and-positions",
  title: "Defects, joints and positions",
  summary: "What can go wrong in a weld and how to correct it, the common joints, and how position changes the job.",
  objectives: ["Recognise porosity, spatter, inclusion, lack of fusion and undercut", "Link each defect to likely causes and checks", "Choose a sensible transfer mode and technique for a joint and position"],
  interactive: ["defect-diagnoser", "joint-position-explorer"],
  units: [
    {
      slug: "weld-defects-and-troubleshooting",
      title: "Weld defects and troubleshooting",
      summary: "What each defect is, what usually causes it, what to check, and which machine problems are for your teacher.",
      objectives: ["Describe the defects the simulator checks", "Match defects to likely causes", "Tell a weld problem from a machine problem"],
      searchQueries: ["porosity spatter incomplete fusion undercut causes", "higher travel speeds spatter undercut penetration", "piece or torch not detected troubleshooting"],
      sections: [
        {
          heading: "Defects the simulator looks for",
          key: "The Defects mark flags porosity, spatter and inclusion. Know what each one looks like.",
          body: `The Analysis screen reports whether defects have **potentially** occurred. The defects it scores include porosity, spatter and inclusion. Five are worth knowing.

| Defect | What you see |
|---|---|
| **Porosity** | Small round holes or pits in or on the weld, made by trapped gas. |
| **Spatter** | Small balls of metal thrown out beside the bead. |
| **Inclusion** | Non-metal material, such as oxide islands, left on or inside the weld. |
| **Lack of fusion (incomplete fusion)** | Weld metal that has not joined the base metal or the earlier pass. Also called cold lap or cold shut. |
| **Undercut** | A groove melted into the base metal at the edge of the bead. |

The Defects mark shows a pass or fail tick. The **Bend test** mark is separate: it shows whether the weld passed or failed a bend test.`,
          diagrams: ["weld-defects"],
          check: {
            question: "Which defect is made of small round holes, caused by trapped gas?",
            right: "Porosity",
            wrong: ["Spatter", "Undercut", "Lack of fusion"],
            why: "Porosity is small gas pockets or holes in the weld metal.",
          },
        },
        {
          heading: "Causes and what to check",
          key: "Most defects trace back to the gas shield, a dirty joint, the settings or your speed and distance.",
          body: `The reference procedures link these causes to these defects. Treat the list as clues to check, one at a time.

| Defect | Likely causes | What to check |
|---|---|---|
| **Porosity** | The gas shield is weak, for example because the contact tip to work distance is too long (named as a common beginner mistake in the aluminium guidelines) or wind blows the gas away. Dirt, oil or moisture on the metal. Too little deoxidizer for the amount of mill scale. | Gas flow and nozzle. Draughts. Distance from the work. A clean joint. |
| **Spatter** | Poor control of the settings. Globular transfer. Too much CO2 in the gas. Higher travel speed. | Voltage and wire speed together. Travel speed. The gas blend. |
| **Lack of fusion** | Poor control of the procedure in short-circuit transfer. A cold, low-heat setting on a metal that carries heat away. The first part of a weld before the metal is warm. | Settings for the thickness. Aim at the joint walls. Travel speed. |
| **Undercut** | Higher travel speed. At higher speeds, wire placement and contamination matter more too. | Travel speed. Torch angle, aim and a clean joint. |
| **Inclusion** | More oxide islands form with more CO2 in the gas. Rust and mill scale add to them. | The gas blend. A clean joint. |
| **Burn-through** | Too much heat on thin metal, which grows as the CO2 share rises. | The thickness against the mode and settings. |

At higher travel speeds the procedures note more spatter, less penetration and more undercut.`,
          info: {
            kind: "cause_effect",
            title: "Porosity from a weak gas shield",
            items: [
              ["The gas shield is weakened", "A long CTWD, a draught, or a low flow."],
              ["Air reaches the molten pool", "The pool is no longer protected."],
              ["Gas is trapped as the pool freezes", "Round holes appear: porosity."],
            ],
          },
          check: {
            question: "Which change is most likely to help against spatter and undercut caused by high speed?",
            right: "Slow down and follow the speed arrows",
            wrong: ["Speed up", "Turn the helmet light off", "Change the polarity during the bead"],
            why: "Higher travel speeds bring more spatter and undercut and less penetration, so a steady, slower pace helps.",
          },
        },
        {
          heading: "Machine problems and who fixes them",
          key: "Start with the light. Anything deeper is for your teacher or technician.",
          body: `Sometimes the problem is the machine rather than your welding.

**The workpiece or torch is not detected.** Try these in order:

1. Adjust the helmet light intensity with the buttons on the front panel.
2. Repeat the light calibration, with nothing in the middle of the scene and the workpiece centred.
3. Try the camera presets for intensity (Low, Medium, High) and temperature (Cool, Neutral, Warm). Choose the temperature that matches the light in the room: cool for blue, neutral for white, warm for yellow.
4. If nothing works, ask your teacher or technician.

**Front panel buttons that do not work.** Tell your teacher. They can run the front panel test.

**Not for students.** A hard reset, camera calibration and focus, electrode calibration, changing settings, updating software, and remote assistance are administrator tasks. Do not try them. **Ask your teacher or technician.**

Never switch the simulator off during an exercise.`,
          info: {
            kind: "steps",
            title: "Torch or workpiece not detected",
            items: [
              ["Helmet light", "Adjust the intensity."],
              ["Light calibration", "Repeat it with a clear, centred scene."],
              ["Camera presets", "Intensity and temperature that suit the room."],
              ["Ask for help", "Your teacher or technician."],
            ],
          },
          check: {
            question: "The camera presets do not fix the detection problem. What should you do?",
            right: "Ask your teacher or technician",
            wrong: ["Open the administrator menu and recalibrate", "Switch the simulator off mid-exercise", "Cover the cameras"],
            why: "Camera calibration and other configuration steps are for the administrator, so ask your teacher or technician.",
          },
        },
      ],
      example: {
        heading: "Pits along the bead",
        scenario: "Your Defects mark failed and the weld shows small pits along one side. The torch was a long way from the work for part of the pass.",
        steps: [
          "Small pits suggest porosity.",
          "A long distance from the work weakens the gas shield, so the distance is the first clue.",
          "Next, check the gas flow on the screen and whether a draught was blowing near the joint.",
          "Check that the joint is clean.",
          "Weld again with a steadier, shorter distance, and compare the Defects mark.",
        ],
        takeaway: "Start with the gas shield: flow, distance and draughts.",
      },
      mistakes: [
        ["Blaming the machine first.", "Check your distance, speed and settings before you assume it is a machine fault."],
        ["Changing four settings at once.", "Change one thing so you know what fixed it."],
        ["Trying to calibrate the cameras yourself.", "That is for the administrator. Ask your teacher or technician."],
      ],
      quiz: [
        q("Which defect is made of small round holes?", "Porosity", ["Spatter", "Undercut", "Inclusion"], "Porosity is made of small gas holes in the weld.", "defects", "remember"),
        q("Small balls of metal thrown out beside the bead are called:", "Spatter", ["Porosity", "Undercut", "Lack of fusion"], "Spatter is metal thrown out beside the bead.", "defects", "remember"),
        q("A groove melted into the base metal at the edge of the bead is:", "Undercut", ["Porosity", "Spatter", "Inclusion"], "Undercut is a groove melted into the base metal beside the weld.", "defects", "remember"),
        q("Which can weaken the gas shield and lead to porosity? Choose all that apply.", ["A long distance from the work", "A draught blowing across the joint"], ["A steady torch", "A clean joint"], "A long CTWD and wind weaken the gas shield, which can lead to porosity.", "defects", "understand", "medium"),
        q("What often happens at higher travel speeds?", "More spatter, less penetration and more undercut", ["Deeper penetration", "No defects", "Smoother bead with better wetting"], "These effects are listed for higher travel speeds.", "defects", "understand", "medium"),
        q("Why do manganese and silicon in the wire matter for defects?", "They lower the chance of porosity by removing oxygen", ["They increase spatter", "They stop the arc", "They cool the contact tip"], "Deoxidizers remove oxygen and nitrogen from the weld, reducing porosity.", "defects", "understand", "medium"),
        q("What is lack of fusion?", "Weld metal that has not joined the base metal or the earlier pass", ["Holes in the weld", "Metal balls beside the bead", "A groove along the edge"], "Incomplete fusion is also called cold lap or cold shut.", "defects", "understand"),
        q("The torch is not detected. What is the first thing to try?", "Adjust the helmet light intensity", ["Perform a hard reset", "Calibrate the electrode", "Update the software"], "Adjust the helmet light first and then repeat the light calibration.", "troubleshooting", "apply"),
        q("Which tasks are for your teacher or technician, not for students? Choose all that apply.", ["A hard reset", "Camera calibration"], ["Adjusting the helmet light", "Saving your exercise"], "Resets, camera calibrations and configuration are administrator tasks.", "troubleshooting", "apply", "medium"),
      ],
      exercise: {
        title: "Find the cause of a defect",
        objective: "Weld one bead, read the Defects mark, and decide what to check.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Defects", "A pass tick in the Defects mark"],
          ["Distance", "Keep a steady distance from the work"],
        ],
        steps: [
          "Weld one bead with a steady distance and speed, then save it.",
          "Open the Analysis screen and check the Defects mark.",
          "If it failed, use the cause table in this lesson to list two things to check.",
          "Weld again, change one of them, and compare the Defects mark.",
        ],
        checklist: ["The Defects mark and which defect is flagged", "Your two suspected causes", "Whether the mark changed on the second attempt"],
      },
    },

    // -------------------------------------------------------------------------------------------
    {
      slug: "joints-and-positions",
      title: "Joints and welding positions",
      summary: "Butt, fillet, lap and pipe joints, the four positions, and how the position changes the choices.",
      objectives: ["Name the common joint types", "Name the four welding positions", "Pick a suitable transfer mode for a position"],
      searchQueries: ["joint types fillet lap butt groove pipe root pass", "welding positions flat horizontal vertical overhead", "vertical up fillet technique weave"],
      sections: [
        {
          heading: "Common joints",
          key: "Butt joints join plates edge to edge. Fillet and lap joints meet at an angle or overlap.",
          body: `Joints are the ways two pieces are brought together.

| Joint | What it is |
|---|---|
| **Bead on plate** | A bead run on a single plate. A good first exercise for angles and speed. |
| **Butt joint (groove)** | Two plates edge to edge. The edges may be square or bevelled. |
| **Fillet joint (T joint)** | Two plates at an angle, usually 90 degrees, with the weld in the corner. |
| **Lap joint** | Two plates that overlap, welded along the edge of the top plate. |
| **Pipe joint** | A pipe to a plate or a pipe to a pipe. The root pass of a pipe is often made with short-circuit transfer. |

The reference procedures give separate guidelines for horizontal fillets and flat butt joints, vertical-down fillets and square butt joints, vertical-up fillets, flat butt joints, and lap welds.

The exercise names the joint and its position. Check them against the workpiece before you start. Place the joint in the correct welding position.`,
          diagrams: ["joint-types"],
          check: {
            question: "Which joint has two plates edge to edge?",
            right: "A butt joint",
            wrong: ["A lap joint", "A fillet joint", "A bead on plate"],
            why: "A butt joint brings two plates together edge to edge.",
          },
        },
        {
          heading: "The four positions",
          key: "Flat is the easiest. Vertical and overhead need low heat and control of the pool.",
          body: `Welding positions are **flat, horizontal, vertical and overhead**. In vertical welding the weld may go up or down.

The position matters because the molten pool is pulled by gravity.

| Mode | Positions it suits |
|---|---|
| Short-circuit transfer | All positions: flat, horizontal, vertical-up, vertical-down and overhead. |
| Axial spray transfer | Flat and horizontal only, because the pool is very fluid. |
| Pulsed spray transfer | Out-of-position welding is possible, because the average heat is lower. |

The SOP reminds you to place the joint in the correct welding position for the exercise. The machine can track in two ways: mono (one camera, steadier detection, better for more complex positions) and stereo (both cameras, more precision). This is an administrator setting, so if detection is poor in a difficult position, tell your teacher.`,
          diagrams: ["weld-positions"],
          info: {
            kind: "comparison",
            title: "Which mode for which position?",
            items: [
              ["Short-circuit", "All positions."],
              ["Axial spray", "Flat and horizontal only."],
              ["Pulsed spray", "Out of position is possible."],
            ],
          },
          check: {
            question: "Which transfer mode is restricted to flat and horizontal positions?",
            right: "Axial spray transfer",
            wrong: ["Short-circuit transfer", "Pulsed spray transfer", "None of them"],
            why: "The high puddle fluidity of axial spray restricts it to the flat and horizontal positions.",
          },
        },
        {
          heading: "Passes, patterns and difficulty",
          key: "Thicker joints need more than one pass. Each pass can use different parameters, so check them with OK.",
          body: `A thicker joint is filled with more than one pass. In the simulator, each pass can be made with different parameters, so press OK to see the parameters of the current pass before you start it. In a multi-pass exercise you can choose each pass on the Analysis screen to see how it was done.

**Patterns.** The exercise may use a straight, triangular, circular, zigzag or rolling pattern, and the weld may be continuous or made in two or three segments. For a vertical-up fillet in short-circuit transfer, one set of guidelines uses a **vee or triangle weave** with a push angle.

**Difficulty.** There are three levels: beginner, intermediate and advanced. Each level is more restrictive, so the higher the difficulty, the smaller the margin of error. Beginners should leave the default values, which are set for beginners.

**Welding from the start.** On some metals the first part of the weld is cooler than the rest. Keep a steady hand and check the start of the bead on the graph.`,
          info: {
            kind: "key_facts",
            title: "Passes and levels",
            items: [
              ["Passes", "Press OK to see the parameters of each pass."],
              ["Patterns", "Straight, triangular, circular, zigzag or rolling."],
              ["Levels", "Beginner, intermediate and advanced."],
              ["Margin of error", "Smaller at a higher level."],
            ],
          },
          check: {
            question: "What happens to the margin of error as the difficulty level goes up?",
            right: "It gets smaller",
            wrong: ["It gets larger", "It disappears for good", "It stays the same"],
            why: "Each level is more restrictive, and the higher the difficulty, the smaller the margin of error.",
          },
        },
      ],
      example: {
        heading: "Picking a mode for a vertical joint",
        scenario: "Your exercise is a fillet joint in the vertical position on thin plate.",
        steps: [
          "The position is vertical, so the pool will tend to run.",
          "Axial spray is out, because it is for flat and horizontal only.",
          "Short-circuit transfer has low heat and works in all positions, so it is the natural choice.",
          "Hold a push angle, keep the pool small and follow the pattern the exercise asks for.",
          "Weld, save and check the technique scores.",
        ],
        takeaway: "Match the mode to the position before you pick up the torch.",
      },
      mistakes: [
        ["Using the settings for the flat position in a vertical weld.", "Check the exercise: the position changes the heat and the technique."],
        ["Forgetting to put the joint in the correct position.", "It is one of the five SOP checks."],
        ["Skipping the check of each pass's parameters.", "Press OK to see the parameters of the pass you are about to make."],
      ],
      quiz: [
        q("Which are the four welding positions?", "Flat, horizontal, vertical and overhead", ["Left, right, up and down only", "Short, long, thin and thick", "Gas, wire, arc and pool"], "The four positions are flat, horizontal, vertical and overhead.", "positions", "remember"),
        q("Which mode can be used in all positions?", "Short-circuit transfer", ["Axial spray transfer", "Globular transfer", "None of them"], "Short-circuit transfer has all-position capability.", "positions", "remember"),
        q("Why is axial spray not used overhead?", "The weld pool is too fluid", ["The wire cannot be fed", "It needs no gas", "It makes no arc"], "The high puddle fluidity restricts axial spray to flat and horizontal.", "positions", "understand", "easy", "spray-position"),
        q("Which joint overlaps two plates?", "A lap joint", ["A butt joint", "A bead on plate", "A T joint"], "A lap joint overlaps two plates and the weld is made along the edge of the top plate.", "joints", "remember"),
        q("Which joint puts two plates at an angle with the weld in the corner?", "A fillet joint", ["A butt joint", "A lap joint", "A bead on plate"], "A fillet weld is made in the corner between two plates at an angle.", "joints", "remember"),
        q("What does the SOP say about the joint position?", "Place the joint at the correct welding position for the exercise", ["Move the joint during the exercise to find a better angle", "The position never matters", "Place it upside down"], "The SOP asks you to place the selected welding joint at the correct position.", "joints", "apply"),
        q("How do you check the parameters of the pass you are about to make?", "Press the OK button", ["Press Cancel twice", "Switch the helmet light off", "Change the polarity"], "Pressing OK shows the pass parameters, which is useful in multi-pass exercises.", "passes", "apply"),
        q("What do the three difficulty levels change?", "How strict the scoring margin is: higher levels have less room for error", ["The colour of the helmet", "The language", "The type of power socket"], "Each level is more restrictive, and a higher difficulty has a smaller margin of error.", "passes", "understand"),
        q("A vertical fillet on thin plate. Which is the sensible choice?", "A low-heat mode such as short-circuit transfer", ["Axial spray transfer at high current", "Switching off the shielding gas", "Welding it flat instead"], "Short-circuit transfer is low heat and works in all positions.", "positions", "apply", "medium"),
      ],
      exercise: {
        title: "A joint in a new position",
        objective: "Weld a bead in a position different from your earlier ones, check your technique scores, and note what changed.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Position", "Joint placed exactly as the exercise describes"],
          ["Angles and aim", "Inside the ranges on the Analysis screen"],
        ],
        steps: [
          "Read the joint and position in the exercise summary.",
          "Place the workpiece in that position, and do the safety checks.",
          "Press OK to see the pass parameters before you start.",
          "Weld the pass, save it and open the Analysis screen.",
          "Compare your technique scores with those from an earlier position.",
        ],
        checklist: ["Joint and position from the summary", "Which technique parameter changed most compared with your earlier exercise", "Your total score"],
      },
    },
  ],
};
