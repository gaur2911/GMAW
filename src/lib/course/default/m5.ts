import { q, AS_SHOWN, FOLLOW_EXERCISE, type ModuleDef } from "./types";

/** Module 5: Equipment settings and reading your results. */
export const MODULE_5: ModuleDef = {
  slug: "equipment-settings-and-results",
  title: "Equipment settings and your results",
  summary: "What voltage, wire speed, polarity and gas flow do, and how to read the Analysis screen and improve.",
  objectives: ["Explain what voltage, wire feed speed and amperage do", "Set polarity, gas flow and the trigger mode correctly", "Read the Analysis screen and turn a score into a plan"],
  interactive: ["analysis-screen-explorer"],
  units: [
    {
      slug: "equipment-settings",
      title: "Voltage, wire speed, polarity and gas flow",
      summary: "The settings you choose on the front panel and what each one controls.",
      objectives: ["Explain how wire feed speed and current are linked", "Describe what voltage sets in a constant voltage system", "Say when to set polarity and how to choose 2T or 4T"],
      searchQueries: ["current versus wire feed speed", "constant voltage power source arc length voltage", "polarity DC+ trigger 2T 4T gas flow settings"],
      sections: [
        {
          heading: "Wire feed speed and current",
          key: "Faster wire means more current. The two rise together.",
          body: `On the front panel you choose either **amperage** or **wire speed** with control 4, and change it with control 3.

For a given wire diameter, **current and wire feed speed rise together**. A low wire feed speed gives a low current. A higher wire feed speed gives a higher current and a higher deposition rate, which is the amount of metal added to the weld.

This also fits the transfer modes:

- **Low current** goes with short-circuit transfer.
- **Higher current** goes with globular, spray and pulsed spray transfer.

Each wire diameter has a limit. Once the current reaches the maximum the wire can carry, adding more wire speed adds more metal but no more current.

The Settings mark on the Analysis screen looks at the voltage, amperage, wire speed and gas you selected for the bead.`,
          info: {
            kind: "cause_effect",
            title: "Turning up the wire feed speed",
            items: [
              ["Wire speed is increased", "More wire is melted each second."],
              ["Current rises", "More heat goes into the joint."],
              ["Deposition rate rises", "More metal is added to the weld."],
            ],
          },
          check: {
            question: "What happens to the current when the wire feed speed goes up?",
            right: "The current goes up",
            wrong: ["The current goes down", "The polarity reverses", "Nothing changes"],
            why: "For a given wire, current and wire feed speed rise together.",
          },
        },
        {
          heading: "Voltage and arc length",
          key: "Voltage sets the arc length. Voltage and wire speed are used together as a pair.",
          body: `Most GMAW power sources are **constant voltage** sources. You set a voltage and a wire feed speed, and the arc length is held where the voltage puts it.

- A **higher voltage** gives a longer arc.
- A **lower voltage** gives a shorter arc. If the arc is set so short that it becomes unstable, the wire stubs into the pool.

Voltage and wire speed are not chosen separately. The reference tables give each wire speed with a matching voltage.

A few more points:

- When an argon blend replaces 100 percent CO2, the guideline voltage is lowered by about 2 volts.
- A lower **arc length setting**, called trim in some machines, gives a shorter arc, and a higher setting gives a longer arc.
- Short-circuit welding uses an **inductance** control. It controls how fast the current rises after a short circuit. More inductance means fewer, bigger droplets and a flatter, better wetted bead. Less inductance means more frequent short circuits with smaller droplets. Inductance has no effect in spray transfer.`,
          info: {
            kind: "comparison",
            title: "Voltage: lower or higher",
            items: [
              ["Lower voltage", "Shorter arc. Too short and the wire can stub."],
              ["Higher voltage", "Longer arc."],
            ],
          },
          check: {
            question: "What does the voltage mainly control?",
            right: "The arc length",
            wrong: ["The wire diameter", "The gas cylinder pressure", "The colour of the helmet display"],
            why: "In a constant voltage system the voltage sets the arc length.",
          },
        },
        {
          heading: "Polarity, gas flow and the trigger",
          key: "Set the polarity before the bead. Match the gas flow to the screen. Choose 2T or 4T if the exercise asks.",
          body: `Three more panel settings:

- **Polarity (control 2).** GMAW normally uses DC+, with the electrode positive. Set the polarity **before** you start the weld bead. Changing it during the exercise has no effect.
- **Gas flow (control 6).** Match the flow the screen asks for. Typical reference flows are 12 to 17 litres per minute for short-circuit transfer and 17 to 21 for spray, but on the machine always follow your screen.
- **Trigger selection (control 5).** The torch trigger works in **two times (2T)** or **four times (4T)**. Choose the one the exercise shows.

If a setting turns red on the screen, change it until it is correct. Arrows show whether to increase or decrease it, and you cannot begin welding with a red setting.`,
          info: {
            kind: "checklist",
            title: "Settings to confirm",
            items: [
              ["Polarity", "Set it before the bead starts."],
              ["Voltage", "Matched to the screen."],
              ["Wire speed or amperage", "Matched to the screen."],
              ["Gas flow", "Matched to the screen."],
              ["Trigger mode", "2T or 4T, as the exercise shows."],
            ],
          },
          check: {
            question: "A setting on the screen is red, with an arrow pointing down. What should you do?",
            right: "Decrease that setting until it is correct",
            wrong: ["Increase the setting", "Ignore it and start welding", "Change the polarity during the bead"],
            why: "The arrows show whether a red setting needs to be increased or decreased, and you must correct it before welding.",
          },
        },
      ],
      example: {
        heading: "Three red settings",
        scenario: "The exercise screen shows voltage and wire speed in red, with arrows pointing up and down.",
        steps: [
          "Read each arrow: it says whether to increase or decrease that setting.",
          "Adjust the wire speed with controls 3 and 4 until it is not red.",
          "Adjust the voltage with control 1 until it is not red.",
          "Check the gas flow and the trigger mode, and set the polarity before the bead.",
          "When nothing is red, press AR and weld.",
        ],
        takeaway: "Follow the arrows, and set polarity before the bead.",
      },
      mistakes: [
        ["Changing the polarity during the weld.", "It has no effect once the exercise is running. Set it before the bead."],
        ["Changing voltage and wire speed without thinking of the pair.", "They are used together. Match both to the screen."],
        ["Thinking more wire speed gives a longer arc.", "Wire speed changes the current. Voltage sets the arc length."],
      ],
      quiz: [
        q("Wire feed speed and current are:", "Linked: they rise together", ["Opposite: one rises as the other falls", "Not linked at all", "The same as the polarity"], "For a given wire, current rises with wire feed speed.", "settings", "understand"),
        q("Which control chooses whether you adjust amperage or wire speed?", "Control 4, the amperage or wire speed selection", ["Control 2, the polarity selection", "Control 14, the helmet light", "Control 16, the zoom"], "Control 4 selects amperage or wire speed, and control 3 adjusts it.", "settings", "remember"),
        q("What does the voltage control mainly set?", "The arc length", ["The wire diameter", "The gas blend", "The torch angle"], "A constant voltage system holds the arc length where the voltage puts it.", "settings", "understand"),
        q("Which setting must be made before the weld bead starts?", "Polarity", ["The gas cylinder size", "The travel speed", "The work angle"], "Polarity should be set before the bead. Changing it during the exercise has no effect.", "settings", "apply", "easy", "polarity-midweld"),
        q("What does a red setting on the screen mean?", "It is incorrect, and you cannot weld until it is fixed", ["It is the best value", "The pass is finished", "The gas has been used up"], "Red settings are incorrect and must be changed. Arrows show the direction.", "settings", "understand"),
        q("2T and 4T describe:", "How the torch trigger works", ["The number of passes", "The type of polarity", "The helmet volume"], "Trigger selection chooses two-times or four-times operation of the gun.", "settings", "remember"),
        q("Which does inductance affect?", "Short-circuit transfer, where it controls how fast the current rises", ["The colour of the helmet", "Spray transfer only", "The gas flow"], "Inductance has an effect only in the short-circuit mode.", "settings", "understand", "medium"),
        q("Which settings does the Settings mark on the Analysis screen look at? Choose all that apply.", ["Voltage", "Gas"], ["Travel angle", "The helmet volume"], "The Settings mark considers the voltage, amperage, wire speed and gas selected for the bead.", "settings", "remember", "medium"),
        q("A student raises the wire speed to get a longer arc. What is wrong?", "Voltage sets the arc length, wire speed changes the current", ["Nothing, wire speed sets the arc length", "Wire speed sets the gas flow", "Wire speed sets the polarity"], "Wire speed and current are linked. The voltage mainly sets the arc length.", "settings", "analyse", "medium"),
      ],
      exercise: {
        title: "Match every setting",
        objective: "Get every setting out of the red, and weld one bead with the settings correct.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Voltage", "Match the value the screen asks for"],
          ["Wire speed or amperage", "Match the value the screen asks for"],
          ["Gas flow", "Match the value the screen asks for"],
          ["Polarity", "Set before the bead starts"],
        ],
        steps: [
          "Open the exercise and read which settings are red, and their arrows.",
          "Set the polarity first.",
          "Adjust the wire speed or amperage, the voltage and the gas flow until nothing is red.",
          "Weld the pass, save it, and open the Analysis screen.",
          "Look at the Settings mark: does it show a pass tick?",
        ],
        checklist: ["The Settings mark (pass or fail tick)", "Anything still red before the pass", "Your total score"],
      },
    },

    // -------------------------------------------------------------------------------------------
    {
      slug: "reading-your-analysis-screen",
      title: "Reading your Analysis screen",
      summary: "The total score, the four summary marks, the parameter values and graphs, and how to turn them into your next change.",
      objectives: ["Name each part of the Analysis screen", "Explain how the total score is made", "Choose one thing to change from your results"],
      searchQueries: ["results and exercise analysis score technique settings defects bend test", "graph view parameter values range progress graph", "pass WPS replay AR views"],
      sections: [
        {
          heading: "The Analysis screen",
          key: "The total score is the average of all the scores. Four marks sit under it.",
          body: `When you finish an exercise you can open the **Analysis** module. It has two views: the graph view, which is the default, and the 3D view.

**Top row:**

- **Pass:** if the exercise has more than one pass, choose each pass to see how it was done.
- **WPS:** review the welding procedure specification of the exercise.
- **Replay:** watch the video of the bead being made.
- **AR:** use this (or the AR button on the front panel) to switch between the graph and the 3D views.

**Score:** the total score of the exercise is the **average of the scores of all the values**. If you reach the passing score, you see a green check mark. If not, your score appears in red. Under it are four marks:

- **Technique:** the average of the scores of the technique parameters, which for GMAW are work angle, travel angle, arc length, travel speed and aim.
- **Settings:** looks at the voltage, amperage, wire speed and gas that you selected for the bead.
- **Defects:** shows whether defects have potentially occurred in the bead.
- **Bend test:** shows whether the bend test was passed or failed.`,
          info: {
            kind: "key_facts",
            title: "The four marks",
            items: [
              ["Technique", "Average of the technique parameter scores."],
              ["Settings", "Voltage, amperage, wire speed and gas."],
              ["Defects", "Whether defects may have occurred."],
              ["Bend test", "Passed or failed."],
            ],
          },
          check: {
            question: "How is the total score of an exercise worked out?",
            right: "It is the average of the scores of all the values",
            wrong: ["It is only the technique score", "It is the best single score", "It is the number of passes"],
            why: "The total score for an exercise is the average of the scores of all the values.",
          },
        },
        {
          heading: "Parameter values, ranges and graphs",
          key: "Each parameter's average must fit between its two range values. The graph shows where you drifted.",
          body: `Below the summary the screen shows:

- A picture of the weld bead you made.
- The **technical parameter values**. For each, the **average value must fit between the two range values**. If it does not, the parameter is out of range.
- A **progress graph** for each technical parameter. Use the navigation buttons to scroll along the graph from the start to the finish of the bead.
- A **numerical score** for each parameter, saying how well you did.

In the graph view the video of your pass keeps playing in the upper right corner. In the 3D view you can choose the welder's perspective or a free perspective, rotate and zoom the workpiece, and move the video. These free controls work only in the free perspective.

All results are saved in the simulator's history.

**Use the graph, not only the average.** A graph that stays near the middle of the range all the way along means a steady pass. A line that drifts toward one side, or jumps, shows where in the bead you lost control.`,
          info: {
            kind: "checklist",
            title: "What to read, in order",
            items: [
              ["Total score", "Green check or red."],
              ["The four marks", "Which one is lowest?"],
              ["Parameter scores", "Which parameter is lowest?"],
              ["The graph", "Where in the bead did it drift?"],
            ],
          },
          check: {
            question: "What does the progress graph for a technical parameter show?",
            right: "How that parameter changed from the start to the finish of the bead",
            wrong: ["Only the final score", "The gas cylinder pressure", "The number of saved exercises"],
            why: "There is a graph for each technical parameter, and you can scroll it from the start to the finish of the weld bead.",
          },
        },
        {
          heading: "From score to next step",
          key: "Find the lowest score, name its cause in welding terms, change one thing, and weld again.",
          body: `Reading the screen is only useful if it changes what you do next. Use this loop after every attempt:

1. **Find the lowest score.** Is it one of the four marks, or one parameter?
2. **Look at the graph** of that parameter to see where it drifted.
3. **Name the cause in welding terms.** For example, a low arc length score may mean the torch drifted away from the work.
4. **Choose one change.** Changing several things at once hides which one helped.
5. **Save, photograph and upload** the new result in this app so you can compare attempts.

When you photograph the Analysis screen, hold the phone straight on, keep glare off the screen, and include the whole screen.

Keep every attempt. A score that goes up, even a little, is progress. The passing score is set by your instructor.`,
          info: {
            kind: "steps",
            title: "The improvement loop",
            items: [
              ["Find the lowest score", "One mark or one parameter."],
              ["Read its graph", "Where did it drift?"],
              ["Name the cause", "In welding terms."],
              ["Change one thing", "Only one."],
              ["Weld, save and upload", "Compare with your last attempt."],
            ],
          },
          check: {
            question: "Why should you change only one thing between attempts?",
            right: "So you can see which change helped",
            wrong: ["Because the simulator allows only one change", "Because extra changes lower the helmet brightness", "Because the Analysis screen resets"],
            why: "Changing one thing at a time lets you see its effect on the next result.",
          },
        },
      ],
      example: {
        heading: "Planning from one result",
        scenario: "Your total score is red. Technique is the lowest mark, and within it the travel angle is out of range.",
        steps: [
          "The lowest mark is Technique, and the lowest parameter is the travel angle.",
          "Open the travel angle graph: it leans away from the middle of the range about halfway along the bead.",
          "The cause: you let the torch lean as you moved. Plan to keep the angle and watch the help circle.",
          "Weld again changing only that, save the result and upload it.",
          "Compare the new travel angle score with the old one.",
        ],
        takeaway: "One score, one cause, one change.",
      },
      mistakes: [
        ["Only looking at the total score.", "Open the four marks, then the parameter scores and graphs to find what to fix."],
        ["Changing everything at once.", "Change one thing per attempt, so the result tells you something."],
        ["Forgetting to save, so there is nothing to upload.", "Save every exercise on the machine before you leave it."],
      ],
      quiz: [
        q("What are the two views of the Analysis module?", "The graph view and the 3D view", ["The helmet view and the panel view", "The score view and the save view", "The pass view and the failed view"], "The analysis has a graph view, shown by default, and a 3D view.", "analysis-screen", "remember"),
        q("What does the Replay button do?", "It plays the video of the bead being made", ["It restarts the exercise", "It resets the polarity", "It prints the score"], "Replay lets you watch the video showing the execution of the weld bead.", "analysis-screen", "remember"),
        q("A green check mark next to your score means:", "You reached the passing score", ["You saved the exercise", "The torch was detected", "The helmet is charged"], "If you reach the score you see a green check icon. If not, the score appears in red.", "analysis-screen", "understand"),
        q("Which technique parameters are scored in GMAW? Choose all that apply.", ["Work angle", "Travel speed", "Aim"], ["Helmet colour", "Cylinder pressure"], "The technique parameters for GMAW are work angle, travel angle, arc length, travel speed and aim.", "analysis-screen", "remember", "medium"),
        q("What does the Defects mark show?", "Whether defects have potentially occurred in the bead", ["Whether the helmet is damaged", "How many passes you made", "How loud the arc was"], "The Defects mark indicates whether defects have potentially occurred.", "analysis-screen", "remember"),
        q("For a technical parameter, what must fit between its two range values?", "The average value", ["The highest spike on the graph", "The exercise name", "The passing score"], "The average value of the parameter must fit in between the two range values.", "analysis-screen", "understand", "medium"),
        q("Which view lets you rotate and zoom the video of your weld?", "The 3D view, in the free perspective", ["The graph view only", "The WPS view", "None of them"], "Rotate, zoom and move are available in the free perspective of the 3D view.", "analysis-screen", "understand", "medium"),
        q("Your arc length score is the lowest. What is the best next step?", "Look at its graph, name the cause, and change one thing", ["Change the polarity, voltage and wire speed together", "Ignore it, the total score matters most", "Delete the exercise"], "Find the lowest score, read the graph, name the cause and change one thing at a time.", "improvement", "apply", "medium"),
        q("When you photograph the Analysis screen for upload, you should:", "Hold the phone straight on, avoid glare and include the whole screen", ["Take a close-up of one number", "Photograph it at an angle in bright light", "Cover half the screen"], "A straight-on photo, with no glare, showing the whole screen, lets the numbers be read correctly.", "improvement", "apply"),
      ],
      exercise: {
        title: "Two attempts, one change",
        objective: "Weld two beads, change only one thing between them, and compare the results.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Attempt 1", "Weld normally, then find your lowest parameter score"],
          ["Attempt 2", "Change only that one thing"],
          ["Upload", "Photograph and upload both results"],
        ],
        steps: [
          "Weld the first attempt, save it and open the Analysis screen.",
          "Find the lowest mark and the lowest parameter, and open its graph.",
          "Write down the cause and the one change you will make.",
          "Weld the second attempt with that one change, save it and open the Analysis screen.",
          "Photograph both Analysis screens and upload them in this app.",
        ],
        checklist: ["The lowest mark and parameter in attempt 1", "The change you made", "Whether that score went up in attempt 2"],
      },
    },
  ],
};
