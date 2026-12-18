import { q, AS_SHOWN, FOLLOW_EXERCISE, type ModuleDef } from "./types";

/** Module 2: GMAW process fundamentals. */
export const MODULE_2: ModuleDef = {
  slug: "gmaw-process-fundamentals",
  title: "How the GMAW process works",
  summary: "What gas metal arc welding is, what the equipment does, and why the process is so widely used.",
  objectives: ["Define GMAW and explain the names MIG and MAG", "Name the four parts of a GMAW system and what each does", "Describe the main advantages and limits of the process"],
  interactive: ["gmaw-process-explorer"],
  units: [
    {
      slug: "how-gmaw-works",
      title: "What GMAW is and how it works",
      summary: "The arc, the continuous wire, the shielding gas, and the equipment that delivers them.",
      objectives: ["Define GMAW in your own words", "Explain MIG and MAG", "Name the four parts of a GMAW system", "List advantages and limits of GMAW"],
      searchQueries: ["gas metal arc welding process definition MIG MAG", "GMAW equipment power source wire drive gun shielding gas", "advantages and limitations of GMAW"],
      sections: [
        {
          heading: "The process in one picture",
          key: "A continuous wire carries the arc, and a gas shield protects the molten weld pool.",
          body: `**Gas metal arc welding (GMAW)** joins metals by heating them with an **arc** between a **continuously fed wire electrode** and the work. The molten weld pool is protected by a **shielding gas** that is supplied from outside.

Three things work together:

- **The arc** supplies the heat that melts the wire and the edges of the joint.
- **The wire** is both the electrode that carries the current and the filler metal that fills the joint.
- **The shielding gas** keeps air away from the molten metal.

GMAW normally uses **DC+ polarity**, which is also called reverse polarity: the electrode is positive.

You may hear it called **MIG** (Metal Inert Gas) or, less often, **MAG** (Metal Active Gas). These are common names for GMAW rather than official terms. MIG refers to the use of inert gases such as argon and helium. MAG is used in Europe for active gas such as carbon dioxide.`,
          info: {
            kind: "key_facts",
            title: "The three parts of the process",
            items: [
              ["Arc", "Heat from the arc melts the wire and the joint."],
              ["Wire electrode", "Fed continuously. It is the electrode and the filler."],
              ["Shielding gas", "Protects the molten weld pool from the air."],
              ["DC+ polarity", "The electrode is positive."],
            ],
          },
          check: {
            question: "What does the shielding gas do in GMAW?",
            right: "It protects the molten weld pool from the air",
            wrong: ["It carries the electric current to the work", "It feeds the wire through the torch", "It cools the helmet"],
            why: "GMAW uses shielding from an externally supplied gas to protect the molten weld pool.",
          },
        },
        {
          heading: "The four parts of a GMAW system",
          key: "Power source, wire drive, gun and cable, gas supply. Each has one clear job.",
          body: `A basic GMAW system has four main parts:

| Part | Job |
|---|---|
| **Power source** | Supplies the welding power. Voltage and wire speed (or current) are set here. |
| **Wire drive** | Pushes the continuous wire from its spool to the gun at the set speed. It also switches the shielding gas on when the trigger is pressed. |
| **Gun and cable** | Carries the welding current, the wire and the shielding gas to the arc. |
| **Shielding gas supply** | A cylinder with a regulator and a flow meter, and a hose to the system. |

Inside the gun, current passes to the wire through the **contact tip**. The gas flows through a **gas diffuser** that spreads it evenly, and the **nozzle** guides it around the arc. The wire runs through a **liner** inside the cable. The trigger starts the wire feed and the gas.

A gas regulator gives two readings: the pressure inside the cylinder, which shows how much gas is left, and the flow rate of the gas leaving the cylinder, measured in litres per minute.

On the AT Weldsim these parts are replaced by the simulator, the torch and the helmet display, but the settings you choose on the front panel stand for the same things.`,
          diagrams: [],
          info: {
            kind: "steps",
            title: "Path of the wire and the gas",
            items: [
              ["Power source", "Sets the electrical output."],
              ["Wire drive", "Feeds the wire at the set speed and opens the gas."],
              ["Cable and gun", "Carry current, wire and gas to the work."],
              ["Contact tip and nozzle", "Pass the current to the wire and guide the gas."],
              ["Arc and weld pool", "The wire melts and joins the base metal."],
            ],
          },
          check: {
            question: "Which part pushes the wire from the spool to the gun?",
            right: "The wire drive",
            wrong: ["The gas regulator", "The contact tip", "The work cable"],
            why: "The wire drive feeds the wire electrode to the gun at the set wire feed speed.",
          },
        },
        {
          heading: "Why GMAW is so widely used",
          key: "GMAW is flexible and clean, but it needs the right mode for the thickness and the position.",
          body: `GMAW is popular because it can weld many materials and thicknesses with simple, affordable equipment.

**Advantages**

- It joins a wide range of materials and thicknesses.
- Electrode efficiency is high, usually between 93 and 98 percent. That is the share of wire that ends up in the weld.
- It can be used in all positions and is easy to adapt to semiautomatic, robotic and automatic welding.
- The bead looks good, there is little slag, and clean-up is fast.
- It makes less fume than stick welding (SMAW) and flux-cored welding (FCAW).

**Limits**

- The low heat of short-circuit transfer restricts it to thin material.
- The high heat of spray transfer generally restricts it to thicker material and to flat or horizontal positions.
- Argon-based shielding gas costs more than 100 percent carbon dioxide.
- Outdoors, wind can blow the gas away, so a windscreen may be needed.`,
          info: {
            kind: "comparison",
            title: "Strengths and limits",
            items: [
              ["Strengths", "Many materials, high wire efficiency, all-position capability, little clean-up."],
              ["Limits", "Mode must suit the thickness and position. Wind can disturb the gas shield."],
            ],
          },
          check: {
            question: "Which is an advantage of GMAW?",
            right: "A minimum of spatter and slag, so clean-up is fast and easy",
            wrong: ["It needs no shielding gas", "It can only weld thick plate", "It always makes more fume than stick welding"],
            why: "GMAW makes little spatter and slag, so clean-up is quick, and it makes less fume than SMAW and FCAW.",
          },
        },
      ],
      example: {
        heading: "Which part is the problem?",
        scenario: "The arc starts but the weld looks rough and pitted, and the wire is feeding normally.",
        steps: [
          "The wire is feeding, so the wire drive and the power source are probably working.",
          "Pitted, rough weld metal points to the shielding gas protecting the pool poorly.",
          "Check the gas side: is the flow set correctly, and is the nozzle clear?",
          "Check the surroundings: is there a draught blowing the gas away?",
          "Change one thing at a time and weld again.",
        ],
        takeaway: "Match the symptom to the part of the system that causes it.",
      },
      mistakes: [
        ["Thinking MIG and GMAW are different processes.", "MIG is a common, non-standard name for GMAW. MAG is another."],
        ["Thinking the wire is only a filler.", "It is both the electrode that carries the current and the filler metal."],
        ["Thinking the gas only matters for looks.", "It protects the molten pool, and it also changes the arc and the shape of the weld."],
      ],
      quiz: [
        q("What does GMAW stand for?", "Gas metal arc welding", ["Gas metal alloy welding", "General metal arc welding", "Gas mixture arc welding"], "GMAW is gas metal arc welding.", "process", "remember"),
        q("What is the wire electrode in GMAW?", "Both the electrode that carries current and the filler metal", ["Only a filler rod", "Only the current carrier", "A tool that cools the pool"], "The continuously fed wire is the electrode and also becomes the weld metal.", "process", "understand"),
        q("Which polarity does GMAW normally use?", "DC+ (reverse), with the electrode positive", ["AC", "DC-, with the electrode negative", "Any polarity, it makes no difference"], "The application of GMAW generally requires DC+ (reverse) polarity to the electrode.", "process", "remember"),
        q("Which name is a common, non-standard name for GMAW using inert gas?", "MIG", ["TIG", "SMAW", "FCAW"], "MIG, Metal Inert Gas, is the common name for GMAW. MAG, Metal Active Gas, is a less common one.", "process", "remember"),
        q("Which four parts make up a basic GMAW system?", "Power source, wire drive, gun and cable, shielding gas supply", ["Power source, anvil, hammer, helmet", "Torch, mirror, clamp, filter", "Wire drive, battery, regulator, ladder"], "The four principal components are the power source, the wire drive, the gun and cable and the shielding gas apparatus.", "equipment", "remember"),
        q("What does a gas regulator with a flow meter show you? Choose all that apply.", ["The pressure inside the cylinder", "The rate of gas flow leaving the cylinder"], ["The wire feed speed", "The arc voltage"], "A regulator shows cylinder pressure, so you know how much gas remains, and the flow rate, measured in litres per minute.", "equipment", "understand", "medium"),
        q("What does the trigger do in a GMAW gun?", "It starts the wire feed and the shielding gas", ["It only switches the helmet light", "It changes the polarity", "It cuts the wire"], "The wire drive has a gas solenoid that opens when the trigger is pressed, and the wire starts to feed.", "equipment", "understand"),
        q("Why is the wire drive important for weld quality?", "A precise, steady wire speed helps good control of the welding procedure", ["It makes the helmet lighter", "It adds colour to the weld", "It cools the contact tip"], "The ability to provide a precise wire speed is important to good welding procedure control.", "equipment", "understand", "medium"),
        q("Which is a limit of GMAW?", "Spray transfer is generally restricted to thicker material and to flat or horizontal positions", ["It cannot weld steel", "It needs a flux coating on the wire", "It can only be used indoors on thin sheet"], "The high heat of spray transfer restricts it to thicker material and flat or horizontal welding positions.", "process", "understand", "medium"),
      ],
      exercise: {
        title: "Watch the process on the machine",
        objective: "Complete one bead and link each setting on the screen to a part of the GMAW system.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Settings", "All settings green before you weld"],
          ["Total score", "Finish the pass and save"],
        ],
        steps: [
          "Before you start, write down which setting on the screen belongs to the power source, which to the wire drive and which to the gas supply.",
          "Match the voltage, wire speed or amperage, and gas flow until none is red.",
          "Pull the trigger and notice that the wire feed and gas start together.",
          "Weld the pass, then save the result.",
        ],
        checklist: ["The Settings mark in the summary", "Which settings were scored: voltage, amperage, wire speed and gas", "Your total score"],
      },
    },
  ],
};
