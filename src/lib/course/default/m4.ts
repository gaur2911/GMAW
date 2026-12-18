import { q, AS_SHOWN, FOLLOW_EXERCISE, type ModuleDef } from "./types";

/** Module 4: Technique parameters. */
export const MODULE_4: ModuleDef = {
  slug: "technique-parameters",
  title: "Technique: angles, distance and speed",
  summary: "The things your hands control: work angle, travel angle, aim, distance from the work and travel speed.",
  objectives: ["Separate the work angle from the travel angle and describe push and drag", "Explain contact tip to work distance, electrode extension and arc length", "Say what too fast and too slow travel do to the weld"],
  interactive: ["torch-angle-explorer", "parameter-explorer"],
  units: [
    {
      slug: "torch-angles-and-aim",
      title: "Torch angles and aim",
      summary: "Work angle, travel angle, push and drag, and where the wire points.",
      objectives: ["Tell the work angle from the travel angle", "Describe push and drag", "Explain what aim means and how the machine shows it"],
      searchQueries: ["work angle travel angle push drag torch help icons", "push angle forehand backhand technique", "weave pattern vertical up fillet technique"],
      sections: [
        {
          heading: "Work angle and travel angle",
          key: "Work angle is the sideways tilt. Travel angle is the tilt along the direction you are moving.",
          body: `The torch is held at two angles at the same time.

| Angle | It describes | In a groove (butt) joint | In a fillet joint |
|---|---|---|---|
| **Work angle** | The sideways tilt of the torch, measured across the joint | The torch splits the joint between the two plates | The torch sits between the two plates. The guideline drawings show about 45 degrees. |
| **Travel angle** | The tilt of the torch along the direction of travel | Leaning forward or backward along the weld line | The same |

On the AT Weldsim, the circle above the torch shows both angles. It changes depending on whether you push or drag. You must hold these angles through the whole pass. If any part of the circle is red, move the torch in the direction it shows, and when the full circle is green you are correct.

Both the work angle and the travel angle are scored on the Analysis screen.`,
          diagrams: ["work-travel-angle"],
          info: {
            kind: "comparison",
            title: "Two angles, two directions",
            items: [
              ["Work angle", "Sideways tilt, across the joint."],
              ["Travel angle", "Tilt along the weld, in the direction of travel."],
            ],
          },
          check: {
            question: "Which angle is the sideways tilt of the torch?",
            right: "The work angle",
            wrong: ["The travel angle", "The arc length", "The aim"],
            why: "The work angle is the sideways tilt. The travel angle is the tilt along the direction of travel.",
          },
        },
        {
          heading: "Push and drag",
          key: "Push leads with the torch. Drag trails behind it. Most reference procedures use a small push angle.",
          body: `The travel angle can lean two ways.

- **Push (forehand, leading angle):** the torch points the way you are travelling, so it pushes the pool ahead of it.
- **Drag (backhand, lagging angle):** the torch points back at the weld you have already made, so it drags the pool behind it.

Notes from the reference procedures:

- Most welding guidelines for steel, stainless steel and aluminium call for a **push angle**, in the range of about 5 to 20 degrees depending on the job.
- Pushing gives a **better view** of the joint, although the hand is exposed to more radiated heat.
- With some metals, such as aluminium, a drag angle leaves the pool without shielding gas and the weld looks gray or black.
- In one set of stainless steel procedures, a backhand technique is described as easier on fillet welds, and forehand is used on butt welds.

Your exercise tells you which to use. The help circle on the screen changes shape depending on whether the exercise expects push or drag. Follow it.`,
          diagrams: ["push-drag"],
          info: {
            kind: "comparison",
            title: "Push or drag",
            items: [
              ["Push (forehand)", "Torch points the way you travel. Better view of the joint."],
              ["Drag (backhand)", "Torch points back at the finished weld."],
            ],
          },
          check: {
            question: "In push welding, where does the torch point?",
            right: "In the direction you are travelling",
            wrong: ["Back at the weld you have already made", "Straight at the ceiling", "Always sideways"],
            why: "Push (forehand) welding points the torch the way you travel. Drag (backhand) points it back at the finished weld.",
          },
        },
        {
          heading: "Aim and weave patterns",
          key: "Aim is where the wire points on the joint. The yellow line shows where the bead belongs.",
          body: `**Aim** is where the wire points on the joint. The machine shows it as a **dashed yellow line** on the workpiece with a **blue arrow** inside the bead that gives the start and the direction. Aim is one of the technique parameters scored on the Analysis screen.

Keep the wire on the line while you hold your angles. Both plates of a fillet should share the heat, so the wire should sit where the two plates meet, and in a groove it should follow the joint line.

Some exercises use a pattern for the torch movement. The exercise options include straight, triangular, circular, zigzag and rolling patterns, and the weld can be continuous or made in two or three segments. In one set of reference guidelines, a vertical-up fillet in short-circuit transfer is welded with a **vee weave or triangle weave** and a push angle.

For a plain bead, keep a straight line and a steady speed.`,
          check: {
            question: "What does the dashed yellow line on the workpiece show?",
            right: "Where the weld bead belongs",
            wrong: ["Where the gas cylinder is", "The maximum safe angle", "The place where to save the exercise"],
            why: "The dashed yellow line shows the position of the bead on the workpiece, and the blue arrow shows the start and direction.",
          },
        },
      ],
      example: {
        heading: "Fixing a low angle score",
        scenario: "Your Analysis screen shows a good travel speed but a low work angle score on a fillet joint.",
        steps: [
          "The work angle is the sideways tilt, so the problem is across the joint, not along it.",
          "Look at the circle above the torch next time. A red part shows which way to move.",
          "Hold the torch between the two plates, near the 45 degrees that the drawings show.",
          "Keep the full circle green for the whole pass, and compare the new score with the old one.",
        ],
        takeaway: "Name the angle first. A work-angle problem is solved sideways.",
      },
      mistakes: [
        ["Mixing up the work angle and the travel angle.", "Work is sideways, across the joint. Travel is along the weld."],
        ["Changing the angle halfway along the pass.", "Choose the angles before you start and hold them for the whole pass."],
        ["Pushing when the exercise expects drag, or the other way round.", "Follow the help circle, which changes with push or drag."],
      ],
      quiz: [
        q("The tilt of the torch along the direction of travel is called:", "The travel angle", ["The work angle", "The arc length", "The aim"], "The travel angle is measured along the direction of travel.", "torch-angles", "remember", "easy", "work-vs-travel"),
        q("The sideways tilt of the torch across the joint is called:", "The work angle", ["The travel angle", "The polarity", "The gas flow"], "The work angle is the sideways tilt.", "torch-angles", "remember", "easy", "work-vs-travel"),
        q("A student tilts the torch sideways and says this changes the travel angle. What is wrong?", "A sideways tilt changes the work angle, not the travel angle", ["Nothing, they are right", "Tilting the torch never changes any angle", "Only the helmet changes angles"], "The work angle is the sideways tilt. The travel angle is along the weld.", "torch-angles", "analyse", "medium", "work-vs-travel"),
        q("What is push (forehand) welding?", "The torch points in the direction of travel", ["The torch points back at the weld", "The torch stays still", "The wire is pushed backwards"], "In push welding the torch leans the way you travel.", "push-drag", "remember"),
        q("Which angle do most of the reference welding procedures call for?", "A small push angle", ["A large drag angle", "No angle at all", "An angle of 90 degrees to the weld line"], "Most guidelines show a push angle, about 5 to 20 degrees in the procedures that give figures.", "push-drag", "understand", "medium"),
        q("What does the circle above the torch on the screen show?", "The work angle and the travel angle", ["Only the battery level", "The gas cylinder pressure", "The number of passes"], "The circle shows the working angle and the travel angle, and changes with push or drag.", "help-icons", "understand"),
        q("The full circle turns green. What does that tell you?", "Your angles are correct", ["The weld is finished", "The exercise is saved", "The gas has run out"], "When you see the full circle in green, the angles are right.", "help-icons", "apply"),
        q("What does the blue arrow inside the bead show?", "The start and direction of the weld bead", ["The helmet light level", "The wire feed speed", "The failed defects"], "The blue arrow shows the start and direction of the bead and the wave pattern.", "aim", "remember"),
        q("Why do many procedures hold a push angle for steel?", "It gives a better view of the joint", ["It stops the wire from melting", "It removes the need for shielding gas", "It lowers the voltage"], "Pushing gives better visibility, although the hand is exposed to more radiated heat.", "push-drag", "understand", "medium"),
      ],
      exercise: {
        title: "Hold your angles",
        objective: "Keep both torch angles inside the green circle for the whole bead, then read your angle scores.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Work angle", "Inside the range shown on the Analysis screen"],
          ["Travel angle", "Inside the range shown on the Analysis screen"],
          ["Aim", "Follow the yellow line and the blue arrow"],
        ],
        steps: [
          "Before you start, check whether the exercise uses push or drag.",
          "Bring the torch to the start of the bead until the white circle narrows.",
          "Move along the yellow line, keeping the full circle above the torch green.",
          "Weld to the end, save the result, then open the Analysis screen.",
          "Look at the average and range for the work angle and the travel angle.",
        ],
        checklist: ["Work angle score and whether its average sits between the two range values", "Travel angle score and range", "Aim score"],
      },
    },

    // -------------------------------------------------------------------------------------------
    {
      slug: "distance-and-travel-speed",
      title: "Distance and travel speed",
      summary: "Contact tip to work distance, electrode extension, arc length and travel speed.",
      objectives: ["Define CTWD, electrode extension and arc length", "Explain why a steady distance gives steady penetration", "Say what too fast and too slow travel do"],
      searchQueries: ["contact tip to work distance electrode extension arc length", "constant voltage power source CTWD current", "higher travel speeds spatter undercut penetration"],
      sections: [
        {
          heading: "Three lengths to keep apart",
          key: "CTWD starts at the contact tip. Extension is the wire you can see. Arc length is only the gap at the end.",
          body: `Three different lengths are easy to confuse.

| Term | What it is |
|---|---|
| **Contact tip to work distance (CTWD)** | Measured from the end of the contact tip to the workpiece. |
| **Electrode extension (stick-out)** | The length of wire that sticks out from the contact tip to the arc. It does not include the arc. |
| **Arc length** | Only the gap between the end of the wire and the weld pool. |

So CTWD is roughly the extension plus the arc length.

Reference values from the guidelines (they are starting points, not rules):

- **Short-circuit transfer:** extension about 10 to 12 mm, and CTWD about 13 mm in the tables.
- **Axial or pulsed spray:** extension about 19 to 25 mm, and CTWD about 16 to 19 mm in the tables.

The Analysis screen scores your arc length, or CTWD, as one of the technique parameters.`,
          diagrams: ["ctwd-arc-length"],
          check: {
            question: "Arc length is the gap between:",
            right: "The end of the wire and the weld pool",
            wrong: ["The contact tip and the workpiece", "The nozzle and the gas cylinder", "The torch and the helmet"],
            why: "Arc length is only the gap between the end of the wire and the pool. CTWD starts at the contact tip.",
          },
        },
        {
          heading: "Why a steady distance matters",
          key: "If the torch drifts away, the current falls and penetration changes. Keep the distance steady.",
          body: `With a typical constant voltage power source, the wire extension acts like a resistor.

- **Longer extension** raises the resistance in the wire, so the **current in the arc goes down**.
- **Shorter extension** lowers the resistance, so the **current goes up**.
- In both cases the voltage stays the same and the arc length stays the same.

Because the current changes when the extension changes, a steady extension is the key to steady penetration along the whole weld. That is why a steady hand is so important in semiautomatic welding.

In the aluminium guidelines, too long a CTWD is named as the most common beginner mistake, because the gas shield becomes insufficient. At the other extreme, a very short arc can become unstable so that the wire stubs into the pool.`,
          info: {
            kind: "cause_effect",
            title: "The torch drifts away from the work",
            items: [
              ["CTWD and extension grow", "More wire sits in the circuit."],
              ["Resistance rises", "The wire carries less current."],
              ["Current in the arc drops", "Penetration is no longer even along the weld."],
            ],
          },
          check: {
            question: "On a constant voltage machine, what happens to the current if the extension gets longer?",
            right: "It goes down",
            wrong: ["It goes up", "It stays exactly the same", "The wire stops melting"],
            why: "A longer extension adds resistance, and the current in the arc decreases.",
          },
        },
        {
          heading: "Travel speed",
          key: "Keep up with the two speed arrows. Too fast gives less penetration, more spatter and undercut.",
          body: `Travel speed is how fast you move along the joint. It decides how much heat each centimetre of the joint receives.

On the screen, two arrows show the speed to keep. **Move forward at the same time as these help guides do.**

At higher travel speeds the reference procedures note a tendency toward:

- more spatter,
- less penetration,
- more undercut,
- a less desirable bead shape, convex and ropey, that does not wet well.

At those speeds, fit-up, wire position and contamination matter more, and slower travel speeds may be needed.

So speed is not a prize. A steady speed that matches the guide gives the best result, and the speed score reflects how close you stay to it.`,
          info: {
            kind: "range",
            title: "Travel speed",
            items: [
              ["Too slow", "You fall behind the arrows. More heat goes into each part of the joint."],
              ["About right", "You move with the arrows at a steady pace."],
              ["Too fast", "You get ahead of the arrows. Less penetration, more spatter and undercut."],
            ],
          },
          check: {
            question: "Which is a likely result of welding at too high a travel speed?",
            right: "Less penetration, more spatter and more undercut",
            wrong: ["Deeper penetration than normal", "No spatter at all", "A wider, flatter bead with better wetting"],
            why: "At higher travel speeds the weld tends to have less penetration, more spatter, more undercut and a less desirable bead shape.",
          },
        },
      ],
      example: {
        heading: "A bead that gets thin at the end",
        scenario: "Your bead looks good at the start but thin at the end, and your travel speed score is the lowest.",
        steps: [
          "A thin end suggests you sped up as you went.",
          "Plan the pass: where you start, where you finish, and the pace in between.",
          "Watch the two speed arrows and move forward at the same time as they do.",
          "Keep the same distance from the work all the way, because a drifting torch also changes the current.",
          "Weld again and compare the speed score.",
        ],
        takeaway: "Match the arrows from the start to the end, and keep the distance steady.",
      },
      mistakes: [
        ["Mixing up arc length and CTWD.", "CTWD starts at the contact tip. Arc length is only the gap from the wire end to the pool."],
        ["Speeding up to finish quickly.", "Higher speeds give more spatter, less penetration and more undercut. Follow the arrows."],
        ["Letting the torch drift away from the work.", "The current falls and penetration changes. Keep the distance steady."],
      ],
      quiz: [
        q("CTWD is measured from:", "The end of the contact tip to the workpiece", ["The nozzle edge to the ceiling", "The wire end to the pool", "The helmet to the torch"], "CTWD runs from the end of the contact tip to the work.", "ctwd", "remember", "easy", "ctwd-vs-arc"),
        q("Arc length is the gap between:", "The wire end and the weld pool", ["The contact tip and the work", "The gas cylinder and the regulator", "The two plates of the joint"], "Arc length is only the gap between the end of the wire and the pool.", "ctwd", "remember", "easy", "ctwd-vs-arc"),
        q("Which term means the length of wire sticking out of the contact tip, not counting the arc?", "Electrode extension (stick-out)", ["Arc length", "Travel angle", "Gas flow"], "Electrode extension is the wire from the contact tip to the arc, without the arc.", "ctwd", "remember"),
        q("A student says arc length and CTWD are the same thing. What do you tell them?", "They are different: CTWD starts at the contact tip, arc length starts at the wire end", ["They are the same, both measured from the nozzle", "They are the same, both measured from the helmet", "They are both measured in volts"], "CTWD includes the extension plus the arc, so it is longer than the arc length.", "ctwd", "analyse", "medium", "ctwd-vs-arc"),
        q("On a constant voltage machine, a longer extension makes the current:", "Fall", ["Rise", "Stay exactly the same", "Reverse direction"], "A longer extension raises the resistance, so the current decreases.", "ctwd", "understand", "medium", "ctwd-current"),
        q("Why is a steady extension important?", "Because the current changes with the extension, and that changes penetration", ["Because it makes the helmet lighter", "Because it controls the colour of the bead", "Because it switches the gas on"], "The consistency of the extension affects the consistency of the penetration.", "ctwd", "understand", "medium"),
        q("How do you keep the correct travel speed on the AT Weldsim?", "Move forward at the same time as the two speed arrows", ["Move as fast as possible", "Stop whenever the arrows move", "Ignore the arrows and watch the wire"], "Try to keep the speed indicated by the two arrows by moving forward at the same time as the help guides.", "travel-speed", "apply"),
        q("Which happens at higher travel speeds? Choose all that apply.", ["More spatter", "Less penetration"], ["A deeper, wider bead", "Better wetting at the toes"], "Higher travel speeds tend to bring more spatter, less penetration and more undercut.", "travel-speed", "understand", "medium", "travel-speed"),
        q("If your travel speed score is low and your bead is thin at the end, what should you try next?", "Match the speed arrows from start to finish", ["Move faster still", "Switch off the speed help", "Change the polarity"], "A steady pace that matches the guide gives the best speed score.", "travel-speed", "apply", "medium"),
      ],
      exercise: {
        title: "Steady distance and steady speed",
        objective: "Weld one bead keeping the same distance from the work and the same pace as the speed arrows, then read your arc length and speed scores.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Arc length or CTWD", "Inside the range shown on the Analysis screen"],
          ["Travel speed", "Inside the range shown on the Analysis screen"],
        ],
        steps: [
          "Set up and do the safety checks.",
          "Start with the white circle narrow, so you are at the right distance.",
          "As you move, watch the distance icon at the tip of the bead and the two speed arrows.",
          "Finish the pass, save it, and open the Analysis screen.",
          "Check which of the two, distance or speed, scored lower, and plan one change for the next attempt.",
        ],
        checklist: ["Arc length or CTWD average and range", "Travel speed average and range", "Which of the two was lower and why"],
      },
    },
  ],
};
