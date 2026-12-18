import { q, AS_SHOWN, FOLLOW_EXERCISE, type ModuleDef } from "./types";

/** Module 1: Safety and the AT Weldsim machine. */
export const MODULE_1: ModuleDef = {
  slug: "safety-and-machine-basics",
  title: "Safety and the AT Weldsim machine",
  summary: "Work safely, know the parts of the simulator, and run and save an exercise the right way.",
  objectives: [
    "Follow the safety checks that come before and during every exercise",
    "Name the main parts of the simulator and what they do",
    "Run an exercise from set-up to a saved result",
  ],
  interactive: ["control-panel-explorer"],
  units: [
    // -------------------------------------------------------------------------------------------
    {
      slug: "safe-practice",
      title: "Safe practice before you weld",
      summary: "The do's and don'ts for the simulator, the room it needs, and the main hazards of real GMAW.",
      objectives: [
        "List the do's and don'ts for using the AT Weldsim",
        "Describe the room and power conditions the machine needs",
        "Name the main hazards of real GMAW and how welders protect themselves",
      ],
      searchQueries: ["SOP dos and don'ts augmented reality welding simulator", "safety precautions electric shock cleaning", "arc rays fumes shielding gas cylinder safety"],
      sections: [
        {
          heading: "Before every exercise",
          key: "Run the same five checks before every exercise, every time.",
          body: `Five checks keep the simulator working properly and make sure your result can be marked.

1. **Fit the right torch.** Make sure the torch for the welding exercise is fitted before you start.
2. **Set the helmet light and check the surroundings.** Do this before you click the AR button. The helmet's lights keep the lighting steady so the cameras can follow the workpiece and the torch.
3. **Choose the workpiece and torch the exercise asks for.** Use the same ones that were selected in the exercise.
4. **Place the joint in the correct welding position.** The exercise expects the joint in the position it names.
5. **Save the exercise afterwards.** Saving keeps the result so it can be looked at whenever it is needed.`,
          info: {
            kind: "checklist",
            title: "Before you press AR",
            items: [
              ["Correct torch fitted", "The torch for this exercise is connected."],
              ["Helmet light set", "The surroundings suit the augmentation."],
              ["Right workpiece and torch", "Exactly as selected in the exercise."],
              ["Joint in the right position", "As the exercise describes."],
              ["Save when you finish", "So the result is available later."],
            ],
          },
          check: {
            question: "When should you save an exercise?",
            right: "After you finish it, so the result is available to look at later",
            wrong: ["Before you start it", "Only if you pass", "Never, the simulator saves it by itself"],
            why: "Saving after the exercise keeps the result available whenever it is needed for evaluation.",
          },
        },
        {
          heading: "What not to do",
          key: "Never switch the simulator off or move the workpiece while an exercise is running.",
          body: `Four things must be avoided:

- **Never switch the simulator off while an exercise is running.**
- **Do not use the simulator in a dusty or hot room.**
- **Do not place the simulator so that strong light shines from the opposite direction.**
- **Do not move the workpiece during an exercise.** Moving it disturbs the augmentation. You may move the workpiece after the welding is finished, for example to look at it.

Why these matter: the simulator works by tracking the workpiece and the torch with the cameras in the helmet. Anything that confuses the cameras, such as strong light from the wrong side or a workpiece that moves, spoils the tracking and your result.`,
          info: {
            kind: "cause_effect",
            title: "Why moving the workpiece is a problem",
            items: [
              ["The workpiece is moved during the exercise", "It is no longer where the cameras expect it."],
              ["The augmentation is disturbed", "The virtual weld no longer sits on the real workpiece."],
              ["Your result suffers", "Move the workpiece only after the weld, for evaluation."],
            ],
          },
          check: {
            question: "You want a better look at the joint while the exercise is running. What should you do?",
            right: "Leave the workpiece where it is and look at it after the weld is finished",
            wrong: ["Move the workpiece a little toward you", "Switch the simulator off and on again", "Turn the workpiece to a new position"],
            why: "Moving the workpiece during an exercise disturbs the augmentation. It can be moved after the welding is finished.",
          },
        },
        {
          heading: "Keeping the machine and yourself safe",
          key: "Dry hands, a dry room, an earthed socket and an undamaged cable keep you safe from electric shock.",
          body: `The simulator is electrical equipment, so the usual rules apply.

| Situation | What to do |
|---|---|
| Room temperature | Use the simulator in a room between +10 and +40 degrees Celsius. |
| Wet conditions | Do not use the equipment in wet conditions. |
| Power socket | Always check that the plug is connected to a properly earthed socket. |
| Power cord and cables | Protect the cord from being walked on or pinched. Keep cables dry, free of oil and grease, and away from hot metal and sparks. |
| Damaged cord | Check the cord and ground conductor often. A damaged cord must be replaced at once. |
| Thunderstorm | Do not use the simulator. Turn it off and disconnect it until the risk of lightning has passed. |
| Repairs | Do not repair, modify or take the simulator apart. Do not use parts that the manufacturer did not supply. Ask your teacher or technician. |
| Cleaning | Clean the helmet and the front panel touch controls with wipes or sprays that contain at least 70 percent alcohol. Dry them well so no liquid pools. |

Touching live electrical parts can cause fatal shocks or severe burns.`,
          check: {
            question: "Which room temperature range is the simulator designed for?",
            right: "Between +10 and +40 degrees Celsius",
            wrong: ["Between -10 and +10 degrees Celsius", "Between +40 and +60 degrees Celsius", "Any temperature, as long as the room is dry"],
            why: "The simulator can be operated safely in a room between +10 and +40 degrees Celsius.",
          },
        },
        {
          heading: "Safety in real GMAW",
          key: "Real arc welding has four big hazards: arc rays, electric shock, fumes and gas cylinders.",
          body: `The simulator is safe, but it trains you for real welding. These are the main hazards of the real process and the protection that goes with each.

| Hazard | Protection |
|---|---|
| Arc rays burn the eyes and skin | Use a shield with the proper filter lens. Wear flame-resistant clothing. Screen other people or warn them not to look at the arc. |
| Electric shock can kill | The electrode and the work circuit are live when the welder is on, and in wire welding so are the wire, reel and gun. Wear dry gloves without holes and keep dry insulation between you and the work. Make sure the work cable is well connected close to the weld. |
| Fumes and gases | Keep your head out of the fume. Use enough ventilation. Do not weld near vapours from degreasing or cleaning fluids. |
| Gas cylinders can explode if damaged | Keep them upright and secured. Keep them away from heat, sparks and the arc. Never let the electrode or any live part touch a cylinder. |

Shielding gases can push air away, so in a confined space make sure the air is safe to breathe. People with a pacemaker should ask their doctor before welding, because welding current creates magnetic fields. Route the electrode and work cables together and never coil the electrode cable around your body.`,
          info: {
            kind: "key_facts",
            title: "Four hazards to remember",
            items: [
              ["Arc rays", "Filter lens and flame-resistant clothing."],
              ["Electric shock", "Dry gloves and good insulation."],
              ["Fumes", "Head out of the fume, enough ventilation."],
              ["Cylinders", "Upright, secured, away from heat."],
            ],
          },
          check: {
            question: "Where should you keep your head while real welding?",
            right: "Out of the fume",
            wrong: ["Directly over the arc to see it better", "As close to the arc as possible", "It makes no difference if you wear a shield"],
            why: "Keeping your head out of the fume, together with enough ventilation, keeps fumes and gases away from your breathing zone.",
          },
        },
      ],
      example: {
        heading: "Arriving at the lab",
        scenario: "You arrive for a practice session. The simulator faces a bright window, so strong light comes from the opposite direction, and a fan has left dust on the table.",
        steps: [
          "Stop before you press the AR button.",
          "Ask your teacher to move the simulator so strong light no longer shines from the opposite direction, and wipe the dust away.",
          "Check that the torch for the exercise is fitted and that you have the workpiece the exercise names, in the right position.",
          "Put on the helmet only now, and check that its light is set.",
          "Start the exercise. When it is finished, save it.",
        ],
        takeaway: "Fix the surroundings first, then start. Save at the end.",
      },
      mistakes: [
        ["Switching the simulator off in the middle of an exercise.", "Finish the pass or leave the exercise from the screen. Never use the power button while an exercise is running."],
        ["Moving the workpiece to get a better view during the weld.", "Keep it still. You can move it after the welding is finished, for evaluation."],
        ["Forgetting to save the exercise.", "Save it every time you finish. The saved result is what you will upload and study."],
        ["Wearing the helmet all the time.", "Wear it only when you are doing a welding exercise."],
      ],
      quiz: [
        q("Which of these is a DO before an exercise?", "Make sure the helmet light is set and the surroundings suit the augmentation", ["Switch the simulator off and on to reset the cameras", "Move the workpiece to a new position", "Clean the helmet with water"], "The helmet light and the surroundings must suit the augmentation before you click the AR button.", "simulator-sop", "remember"),
        q("What must you NOT do while an exercise is running?", "Change the position of the workpiece", ["Look at the screen", "Hold the torch", "Wear the helmet"], "Moving the workpiece during an exercise disturbs the augmentation.", "simulator-sop", "remember", "easy", "moving-workpiece"),
        q("Why is it important to save the exercise?", "So the result is available to evaluate whenever it is needed", ["It makes the next exercise start faster", "It resets the camera tracking", "It switches the helmet light off"], "After an exercise, always save it so the result can be evaluated later.", "simulator-sop", "understand"),
        q("Which conditions should you avoid for the simulator? Choose all that apply.", ["A dusty room", "Strong light shining from the opposite direction"], ["A room between +10 and +40 degrees Celsius", "A properly earthed socket"], "Dust, high temperature and excessive light from the opposite direction all upset the simulator.", "simulator-sop", "understand", "medium"),
        q("What should you do before connecting the simulator to a power socket?", "Check that the socket is properly earthed", ["Wet the cable to keep it cool", "Remove the grounding prong", "Coil the cable tightly around the plug"], "Always check that the supply is earthed and the plug is connected to a properly earthed socket.", "machine-safety", "apply"),
        q("What should you use to clean the helmet and the front panel touch controls?", "Wipes or sprays with at least 70 percent alcohol, then dry them well", ["A wet cloth with plain water", "Any oil-based spray", "Nothing, they must never be cleaned"], "Use wipes or sprays with at least 70 percent alcohol and dry the surfaces thoroughly so liquid does not pool.", "machine-safety", "remember"),
        q("A thunderstorm starts while you are in the lab. What should you do with the simulator?", "Turn it off and disconnect it until the risk of lightning has passed", ["Keep using it, it is safe indoors", "Move it closer to the window", "Only switch off the helmet"], "Do not use the simulator during a thunderstorm. Turn the equipment off and disconnect the input power.", "machine-safety", "apply"),
        q("In real wire welding, which parts are electrically live when the welder is on?", ["The electrode and the work circuit", "The wire, the reel and the welding gun"], ["Only the work table", "Only the gas cylinder", "Nothing, they are only live during the arc"], "In semiautomatic wire welding the electrode, reel, welding head and gun are also live, so wear dry gloves and keep insulated.", "real-welding-safety", "understand", "medium"),
        q("Which protection goes with arc rays?", "A shield with the proper filter lens and flame-resistant clothing", ["A paper mask", "Ordinary sunglasses", "Wet clothing"], "Arc rays burn, so use a shield with the proper filter and clothing made of flame-resistant material.", "real-welding-safety", "remember"),
      ],
      exercise: {
        title: "Safety checks and a first practice run",
        objective: "Do every safety check, then complete one short bead with the default beginner settings and save the exercise.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Safety checks", "All five checks ticked before you press AR"],
          ["Finishing", "Weld until the screen says the weld is completed"],
          ["Total score", "Any score is fine for this first run"],
        ],
        steps: [
          "Tick every item of the pre-exercise checklist in this app.",
          "Fit the torch the exercise names and pick the workpiece it names, in the position it describes.",
          "Check the room: no strong light from the opposite direction, no dust, and nobody moving the workpiece.",
          "Put on the helmet, check that its light is on, then pull the torch trigger or press the AR button.",
          "Weld until the screen says that the weld is completed, then press the Cancel button.",
          "Choose View result and save the exercise.",
        ],
        checklist: ["The total score and whether it shows a green check or red", "The four summary marks: Technique, Settings, Defects and Bend test", "That the exercise is saved and you can open it again"],
      },
    },

    // -------------------------------------------------------------------------------------------
    {
      slug: "meet-the-at-weldsim",
      title: "Meet the AT Weldsim",
      summary: "The control panel, the helmet, the torch connection and the three kinds of user.",
      objectives: ["Name the parts of the control panel and say what each does", "Describe the AR helmet and how to wear it", "Say which settings you may touch and which belong to the administrator"],
      searchQueries: ["control panel voltage polarity gas flow OK cancel AR button", "AR helmet cameras display", "login guest administrator student"],
      sections: [
        {
          heading: "The control panel",
          key: "Number 10 starts the augmentation, OK confirms or opens the welding specification, and Cancel goes back.",
          body: `The front panel has these numbered parts:

| No. | Part | What it does |
|---|---|---|
| 1 | Voltage adjustment | Sets the voltage. |
| 2 | Polarity selection | Set it before you start the weld bead. Changing it during the exercise has no effect. |
| 3 | Amperage or wire speed adjustment | Changes the value that is selected. |
| 4 | Amperage or wire speed selection | Chooses whether you adjust amperage or wire speed. |
| 5 | Trigger selection | Chooses two-times (2T) or four-times (4T) operation of the gun trigger. |
| 6 | Shielding gas flow adjustment | Sets the gas flow for GMAW. |
| 7 | Navigation buttons | Scroll left, right, up and down through the menus. |
| 8 | OK | Confirms a choice. During a welding practice it also opens the welding specification. |
| 9 | Cancel | Exits or goes back. It can also be used for other actions during the exercise. |
| 10 | AR button | Activates augmented reality. |
| 12 | System settings | For the administrator only. During an exercise it opens the video settings. |
| 13 | On/Off button | Switches the simulator on and off. |
| 14 | Helmet light | Changes the intensity of the helmet light. |
| 15 | Volume | Adjusts the volume of the helmet sound. |
| 16 | Zoom | Adjusts the zoom of the helmet and simulator displays. |
| 17 | GMAW and GTAW torch connector | Where the torch plugs in. |
| 18 | Helmet cable | Connects the helmet. |

Tap the numbers in the interactive control panel on the last page of this lesson to see each part.`,
          diagrams: ["control-panel"],
          check: {
            question: "Which button activates augmented reality?",
            right: "The AR button",
            wrong: ["The Cancel button", "The helmet light button", "The Zoom button"],
            why: "The AR button activates augmented reality.",
          },
        },
        {
          heading: "The AR helmet",
          key: "The helmet shows you the real workpiece with the virtual weld on top, so wear it only for exercises.",
          body: `The AR helmet has two high-resolution micro cameras and a 4.7 inch screen. The real surroundings and the simulator's virtual items are shown together on that screen, and they interact, which gives a realistic welding experience.

- **Lights.** The helmet has LED lights that keep the ambient light stable. The machine vision needs this to work properly.
- **Speaker.** It plays the sounds of the welding process.
- **Fit.** Adjust the harness depth with the top of the harness and the knob, tilt the helmet forward with the slots on the right of the headband, and set the distance between your face and the lens with the black tabs. Keeping the lens as far from your eyes as is comfortable is recommended.

Wear the helmet **only when you perform a welding exercise**.

The torch plugs in at the torch connector on the control panel. Line up the pins with the holes, insert the connector and turn the collar clockwise to tighten it.`,
          info: {
            kind: "key_facts",
            title: "What is in the helmet",
            items: [
              ["Two cameras", "They follow the workpiece and the torch."],
              ["4.7 inch screen", "Shows the real scene with the virtual items."],
              ["LED lights", "Keep the light steady for the cameras."],
              ["Speaker", "Plays the welding sounds."],
            ],
          },
          check: {
            question: "Why does the helmet have LED lights?",
            right: "To keep the ambient light stable so the machine vision works properly",
            wrong: ["To keep the lens warm", "To show the score during the exercise", "To signal that the torch is connected"],
            why: "The LED lights maintain the stable light the machine vision technology needs.",
          },
        },
        {
          heading: "Who can use what",
          key: "Students use the course and open practices. Settings belong to the administrator.",
          body: `There are three kinds of profile.

- **Guest user.** No password. You only choose which hand the person doing the open practice uses.
- **Student user.** You sign in with the password given to your profile. Student profiles are created by the instructor.
- **Administrator.** The administrator opens the configuration menu.

The configuration menu holds things such as language, units, camera set-up, software updates and recalibration. **Students are not meant to use it.** If something needs changing there, or the machine needs a reset or a calibration, ask your teacher or technician.

After you sign in, the menu shows the course and the practices set up by the instructor. It also offers open practices for demonstrations.`,
          check: {
            question: "Your teacher says the cameras need recalibrating. Who does that?",
            right: "Your teacher or technician, using the administrator settings",
            wrong: ["Any student, from the front panel", "The student who noticed it, using the guest profile", "Nobody, it fixes itself"],
            why: "The configuration menu is for the administrator. Students should not use it and should ask their teacher or technician.",
          },
        },
      ],
      example: {
        heading: "Setting up for your first bead",
        scenario: "You are about to start an exercise. The gas flow reads wrongly on the screen and you are not sure about the polarity.",
        steps: [
          "Use the Navigation buttons to find the settings shown on the screen.",
          "Use the voltage, amperage or wire speed, and gas flow controls to match the values the screen asks for.",
          "Set the polarity before you start the weld bead, because changing it later in the exercise has no effect.",
          "Choose 2T or 4T with the trigger selection button if the exercise asks for it.",
          "Press AR when everything is set.",
        ],
        takeaway: "Polarity is set before the bead. The other settings must match the screen before you can weld.",
      },
      mistakes: [
        ["Changing the polarity in the middle of the weld bead.", "Set it before the bead starts. Changing it during the exercise has no effect."],
        ["Opening the configuration menu to fix a problem.", "That menu is for the administrator. Ask your teacher or technician."],
        ["Confusing OK with Cancel.", "OK confirms, and opens the welding specification during a practice. Cancel goes back."],
      ],
      quiz: [
        q("Which control sets the shielding gas flow?", "Number 6, the shielding gas flow adjustment", ["Number 1, voltage adjustment", "Number 14, helmet light", "Number 16, zoom"], "Number 6 adjusts the shielding gas flow.", "control-panel", "remember"),
        q("What does the OK button do during a welding practice, besides confirming?", "It opens the welding specification", ["It switches the helmet off", "It saves the exercise automatically", "It changes the polarity"], "OK confirms a choice and also opens the welding specification (WPS) during a practice.", "control-panel", "remember"),
        q("When must you set the polarity?", "Before you start the weld bead", ["During the weld bead", "After the exercise", "Only at the end of the practice"], "Polarity should be adjusted before starting the bead. Changing it during the exercise has no effect.", "control-panel", "apply", "easy", "polarity-midweld"),
        q("What does the trigger selection button choose?", "Whether the gun trigger works in two times or four times", ["The torch type", "The type of workpiece", "The helmet volume"], "Trigger selection sets two-times (2T) or four-times (4T) operation of the gun.", "control-panel", "remember"),
        q("How many cameras does the AR helmet have?", "Two micro cameras", ["One camera", "Four cameras", "None, it uses the monitor"], "The helmet has two high-resolution micro cameras and a 4.7 inch screen.", "helmet", "remember"),
        q("When should you wear the helmet?", "Only when you perform a welding exercise", ["All the time in the lab", "Only when saving the result", "Only when switching the machine on"], "Wearing the helmet only during a welding exercise is recommended.", "helmet", "remember"),
        q("What is the job of the Cancel button?", "Exit or go back", ["Start augmented reality", "Raise the volume", "Select 4T"], "Cancel exits or returns. It can also trigger other actions during the exercise.", "control-panel", "remember"),
        q("Who should use the system settings and configuration menu?", "The administrator", ["Every student", "Any guest user", "Whoever holds the torch"], "The system settings are for the administrator. Students should ask their teacher or technician.", "user-profiles", "understand", "medium"),
      ],
      exercise: {
        title: "Find every control",
        objective: "Find and use the controls on the front panel and in the helmet, then complete one short bead.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Settings", "Every setting on the screen green before you weld"],
          ["Total score", "Any score is fine, finish the pass"],
        ],
        steps: [
          "Before you start, point to controls 1 to 6 on the panel and say what each one does.",
          "Fit the torch and put on the helmet. Adjust the harness, angle and distance until it is comfortable.",
          "Use the helmet light button, then the volume button, then the zoom button, and notice what each changes.",
          "Set the voltage, wire speed or amperage and gas flow so the settings on the screen are not red.",
          "Press AR, weld the pass, then save the exercise.",
        ],
        checklist: ["Which settings were red at the start and what you changed", "The Settings mark in the summary", "Your total score"],
      },
    },

    // -------------------------------------------------------------------------------------------
    {
      slug: "run-and-save-an-exercise",
      title: "Running and saving an exercise",
      summary: "Light calibration, detection, the help icons, finishing the pass and saving.",
      objectives: ["Describe the steps from put-on-the-helmet to saved result", "Read the detection stripes and the red and green help icons", "Explain what to do when the workpiece or torch is not detected"],
      searchQueries: ["execution of a practice light calibration detection", "help icons red green working angle travel angle", "piece or torch not detected helmet light intensity"],
      sections: [
        {
          heading: "Start of an exercise: light calibration",
          key: "Calibrate the light with the workpiece clear and centred, and match the two circles.",
          body: `Put on the helmet (it should fit properly and feel comfortable) and pull the torch trigger or press the AR button.

**The first time you practise, you do a light calibration.** It adjusts the camera settings (temperature and intensity) to the lighting in the room. It is also a good idea to do it again if you change your location.

1. Check that the helmet light is on.
2. A dashed circle appears in the centre of the screen.
3. Aim the helmet at the workpiece so the dashed circle lines up with the solid circle.
4. Adjust your distance so both circles are the same size.
5. When they match, the calibration runs by itself and a message tells you when it has finished.

The workpiece must be seen with nothing in the middle of the scene, such as the torch or your hands, and the image must be as centred as possible.`,
          info: {
            kind: "steps",
            title: "Light calibration",
            items: [
              ["Helmet light on", "Check it before you start."],
              ["Dashed circle", "Appears in the centre of the screen."],
              ["Line up the circles", "Aim at the workpiece until the dashed and solid circles overlap."],
              ["Match the size", "Move closer or farther until both circles are the same size."],
              ["Wait for the message", "It tells you the calibration is finished."],
            ],
          },
          check: {
            question: "During light calibration, what must be in the middle of the scene?",
            right: "Nothing: the workpiece must be seen without the torch or your hands in front of it",
            wrong: ["Your hand holding the torch", "The torch pointing at the screen", "Another workpiece"],
            why: "The piece must be seen without any object in the middle of the scene, and the image should be as centred as possible.",
          },
        },
        {
          heading: "Detection and the settings panel",
          key: "At least two stripes must be filled for the workpiece and the torch to be detected. Red settings must be fixed before you can weld.",
          body: `Once the simulation starts, the screen shows what the cameras can see.

- **Detection of the workpiece and the torch.** If the coverage is good, the symbol is filled in. At least two of the stripes shown must be filled. It turns red if the item is not detected. The causes can be markers that are not detected, a wrong position of the person, or light calibration that was not done correctly.
- **Settings.** The screen shows the intensity (voltage and amperage), the wire speed, the gas flow and other settings, such as welding in two or four times.
- **Red settings are wrong.** If a setting is red it is incorrect, and you cannot start welding until it is changed. The arrows tell you whether to increase or decrease it.
- **Lost detection while welding.** The workpiece icon or the torch icon turns red in the upper left corner. If the loss continues, welding stops and the scene lights up automatically.

If the settings panel is hidden for the exercise, you will not see these values while welding.`,
          info: {
            kind: "cause_effect",
            title: "A red torch or workpiece icon",
            items: [
              ["Markers not seen, a wrong position or poor light calibration", "The cameras lose the item."],
              ["The icon turns red in the upper left corner", "The loss is shown on screen."],
              ["If the loss continues", "Welding stops and the scene lights up."],
            ],
          },
          check: {
            question: "A setting on the screen is red. What does that mean?",
            right: "It is incorrect and must be changed, or you cannot start welding",
            wrong: ["It is perfect for this exercise", "The helmet battery is low", "The exercise is finished"],
            why: "Red settings are incorrect. They must be changed before you can start welding, and the arrows show which way to go.",
          },
        },
        {
          heading: "The help icons",
          key: "Red means move, green means correct. Keep the full circle green for the whole pass.",
          body: `Once you start you will see red, yellow, blue and green arrows and marks on the workpiece. They are the help icons. They turn **red when the position or distance is not correct** and **green when it is correct**.

1. A **dashed yellow line** shows where the bead goes on the workpiece.
2. A **blue arrow** inside the bead shows the start and direction of the weld bead and the wave pattern.
3. A **white circle** shows the position of the torch. The wider the circle, the farther you are from the coupon, so get closer until it narrows. This icon disappears once welding starts.
4. A **circle above the torch** shows the work angle and the travel angle, and it changes depending on whether you push or drag. Keep these angles through the whole pass. If part of the guide is red, move the torch the way it indicates. You know you are right when you see the full circle in green.
5. A similar icon at the tip of the bead shows the distance between the torch and the bead, and tells you to move closer to or farther from the workpiece.
6. Two **arrows show the travel speed**. Move forward at the same time as these help guides do.

The help icons can be hidden in some exercises, so practise judging your angle, distance and speed without waiting for them to turn green.`,
          check: {
            question: "What does a red help icon tell you?",
            right: "The position or distance is not correct, so move the torch the way it indicates",
            wrong: ["The weld is perfect", "The exercise has been saved", "The helmet light is too bright"],
            why: "Help icons appear in red if the position or distance is not correct and in green when they are correct.",
          },
        },
        {
          heading: "Finishing and saving",
          key: "Keep welding until the screen says the weld is completed, then view the result and save it.",
          body: `You can see the parameters of the welding pass at any time by pressing the **OK** button. This is very useful in an exercise with more than one pass, because each pass can use different parameters.

Keep welding until the screen says **"Weld completed. Press the Cancel button"**. If you do not see that message, the pass has not yet been completed.

When the exercise is finished you can:

- **View result.** This is also where you save the exercise.
- **Clear the weld and restart.**
- **Continue the weld,** if the bead was not completed.
- **Go back to the activity selection.**

If the workpiece or torch is not detected, try these in order: adjust the helmet light intensity with the panel buttons; then repeat the light calibration; then adjust the camera intensity (Low, Medium or High) and temperature (Cool, Neutral or Warm, to match the colour of the room light). If none of that works, ask your teacher or technician. Camera set-up and recalibration are not for students.`,
          info: {
            kind: "steps",
            title: "If the workpiece or torch is not detected",
            items: [
              ["Helmet light", "Adjust the intensity with the panel buttons."],
              ["Light calibration", "Repeat it, with nothing in the middle of the scene."],
              ["Camera preset", "Try the intensity and temperature presets that suit the room."],
              ["Still not working", "Ask your teacher or technician."],
            ],
          },
          check: {
            question: "How do you know the pass is complete?",
            right: "The screen says the weld is completed",
            wrong: ["The torch trigger clicks", "The helmet light turns off", "The workpiece icon turns red"],
            why: "Continue until the screen shows the message that the weld is completed. Without it, the pass is not complete yet.",
          },
        },
      ],
      example: {
        heading: "A torch that will not be detected",
        scenario: "You press AR but the torch icon stays red, and a classmate has just changed the lights in the room.",
        steps: [
          "Check that the helmet light is on and raise its intensity a little.",
          "Take everything out of the centre of the scene and repeat the light calibration.",
          "If it still fails, try the camera presets for intensity and temperature while looking at the workpiece.",
          "Choose the temperature preset that matches the colour of the room light: cool for blue, neutral for white, warm for yellow.",
          "If nothing helps, ask your teacher or technician. Do not open the configuration menu.",
        ],
        takeaway: "Start with the light. Ask for help rather than changing the machine's settings.",
      },
      mistakes: [
        ["Ignoring a red icon and carrying on.", "Red means the position or distance is wrong. Correct it until the guide is green."],
        ["Stopping before the weld-completed message.", "Keep welding until the screen says the weld is completed."],
        ["Leaving without saving.", "Choose View result, then save the exercise."],
        ["Trying to fix cameras yourself.", "Adjust the light first. Anything else is for your teacher or technician."],
      ],
      quiz: [
        q("What does the first light calibration adjust?", "The camera settings, temperature and intensity, to the lighting in the room", ["The voltage of the torch", "The wire feed speed", "The volume of the helmet"], "The light calibration adjusts the video device settings, temperature and intensity, to suit the room lighting.", "exercise-flow", "understand"),
        q("How many stripes must be filled for the workpiece or torch to be detected well?", "At least two", ["Only one", "All of them", "None, a red icon is fine"], "It is important that at least two of the stripes shown are filled.", "exercise-flow", "remember", "easy", "detection"),
        q("What happens if a setting on the screen is red?", "You cannot start welding until you change it", ["The weld is scored extra high", "The pass is saved automatically", "The helmet turns off"], "If the settings are red they are incorrect and must be changed, otherwise you cannot start welding.", "exercise-flow", "understand"),
        q("What do green help icons show?", "The position or distance is correct", ["The camera is off", "The exercise is saved", "The settings are wrong"], "Help icons turn green when the parameters are correct and red when they are not.", "help-icons", "remember"),
        q("What does the wide white circle near the torch tip mean?", "You are far from the workpiece, so get closer until it narrows", ["You are too close to the workpiece", "The wire has run out", "The gas flow is too high"], "The wider the circle, the farther you are from the coupon. Get closer until it narrows.", "help-icons", "apply"),
        q("Which button shows the parameters of the welding pass at any time?", "OK", ["Cancel", "AR", "Zoom"], "Pressing OK lets you check the pass parameters at any time. This is useful in multi-pass exercises.", "exercise-flow", "remember"),
        q("When can you leave the weld knowing the pass is complete?", "When the screen shows that the weld is completed", ["When the white circle disappears", "When you hear the first sound", "When the torch is vertical"], "Weld until you see the weld completed message. Without it the pass has not yet been completed.", "exercise-flow", "apply"),
        q("The torch is not detected. Which action should come FIRST?", "Adjust the helmet light intensity", ["Open the configuration menu and recalibrate the cameras", "Switch the simulator off", "Move the workpiece away"], "Adjust the helmet light first, then repeat the light calibration. Camera set-up is for the technician.", "troubleshooting", "apply", "medium"),
        q("What should you do if the light and presets do not solve the detection problem?", "Ask your teacher or technician", ["Perform a hard reset yourself", "Keep welding anyway", "Hide the helmet cable"], "Resets and camera calibrations are administrator tasks. Ask your teacher or technician.", "troubleshooting", "apply"),
      ],
      exercise: {
        title: "Calibrate, weld and save",
        objective: "Do the light calibration, keep all help icons green through one bead, and save the result.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Help icons", "Keep the circle above the torch green as long as you can"],
          ["Detection", "Torch and workpiece icons filled, not red"],
          ["Total score", "Do better than your first run"],
        ],
        steps: [
          "Do the safety checks and put on the helmet.",
          "Press AR and do the light calibration if the machine asks for it: line up the circles and match their size.",
          "Set the polarity before the bead, then match every setting that is red.",
          "Bring the torch to the start of the bead until the white circle narrows, then weld along the yellow line, following the blue arrow.",
          "Weld until the screen says the weld is completed, press Cancel, then view and save the result.",
        ],
        checklist: ["How long the help circle stayed green", "Any red detection icons during the pass", "The four summary marks and the total score"],
      },
    },
  ],
};
