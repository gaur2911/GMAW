import { q, AS_SHOWN, FOLLOW_EXERCISE, type ModuleDef } from "./types";

/** Module 3: Shielding gas, wire and metal transfer modes. */
export const MODULE_3: ModuleDef = {
  slug: "shielding-gas-wire-and-transfer-modes",
  title: "Shielding gas, wire and metal transfer",
  summary: "How the gas and the wire you choose shape the arc, and the four ways metal crosses it.",
  objectives: ["Explain what shielding gas does and how common gases differ", "Read a wire classification such as ER70S-3", "Compare the four metal transfer modes"],
  interactive: ["transfer-mode-explorer"],
  units: [
    {
      slug: "shielding-gas-and-wire",
      title: "Shielding gas and wire",
      summary: "Inert and reactive gases, common blends for steel, gas flow, and what is in the wire.",
      objectives: ["Tell inert gases from reactive gases", "Say how argon and carbon dioxide change the weld", "Explain why gas and wire are chosen together", "Read the parts of ER70S-3"],
      searchQueries: ["shielding gases argon helium carbon dioxide oxygen inert reactive", "shielding gas blends carbon steel short-circuit spray", "ER70S-3 classification deoxidizers electrode diameter"],
      sections: [
        {
          heading: "Inert and reactive gases",
          key: "Argon and helium do not react with the pool. Carbon dioxide and oxygen do.",
          body: `The shielding gas has to protect the molten weld pool, and it also shapes the arc and the weld.

| Gas | Type | What it does |
|---|---|---|
| **Argon** | Inert | The most common inert gas. It does not react with the pool, makes arc starting easier, and gives a deep, finger-like penetration. It is the main part of most blends. |
| **Helium** | Inert | Conducts heat very well, so penetration is broader and less deep. It makes the pool more fluid. |
| **Carbon dioxide (CO2)** | Reactive | Reacts with the pool in the arc. It gives deep and broad penetration, but more spatter and more oxide islands on the weld. |
| **Oxygen** | Reactive | In small additions of 1 to 5 percent with argon, it improves arc stability and bead appearance. |

An **inert** gas does not combine chemically with the molten pool. A **reactive** gas does, and the effect can be useful.

Aluminium, magnesium, copper and titanium need 100 percent inert gas. Carbon steel and stainless steel usually get a better arc from a small addition of reactive gas.

The gas also changes the shape of the bead. With a pure argon shield and carbon steel the bead becomes very convex, and adding carbon dioxide or oxygen makes it flatter and more acceptable.`,
          info: {
            kind: "comparison",
            title: "Argon or carbon dioxide?",
            items: [
              ["Argon", "Inert. Deep, finger-like penetration. Easy arc starting."],
              ["Carbon dioxide", "Reactive. Deep, broad penetration. More spatter and oxide islands."],
            ],
          },
          check: {
            question: "Which of these is an inert shielding gas?",
            right: "Argon",
            wrong: ["Carbon dioxide", "Oxygen", "Hydrogen"],
            why: "Argon and helium are the two inert shielding gases. Carbon dioxide, oxygen and hydrogen are reactive.",
          },
        },
        {
          heading: "Common blends for steel",
          key: "Short-circuit transfer likes more carbon dioxide. Spray and pulsed transfer need mostly argon.",
          body: `Gas blends are named by the percentage of each gas. Two-part blends are the most common.

| Blend | Typical use on carbon steel |
|---|---|
| 100% CO2 | Short-circuit transfer. Inexpensive but with more spatter. |
| 75% argon + 25% CO2, or 80% argon + 20% CO2 | Short-circuit transfer. Reduces spatter and improves bead appearance. |
| 90% argon + 10% CO2 | Axial spray or pulsed spray. Broader penetration than argon with oxygen. |
| 95% argon + 5% CO2 | Pulsed spray on carbon steel. More fluid pool. |
| 98% argon + 2% CO2, or 98% argon + 2% oxygen | Spray or pulsed spray, often for fast welding on thin sheet. |
| Up to 18% CO2 in argon | The limit for axial spray and pulsed spray with CO2. |

Rule of thumb from the table: **more carbon dioxide suits low-heat short-circuit welding, and mostly argon suits high-energy spray welding.**

**Gas flow.** The flow rate is measured in litres per minute. For short-circuit transfer it is usually 12 to 17 litres per minute. For globular or axial spray transfer it is usually 17 to 21 litres per minute. A bigger wire may need more, and helium needs more because it is lighter. On the AT Weldsim, set the flow to what your screen asks for.`,
          info: {
            kind: "range",
            title: "Gas for the transfer mode",
            items: [
              ["More CO2", "Short-circuit transfer, for example 75 to 80 percent argon with 25 to 20 percent CO2."],
              ["Balanced", "Pulsed spray, for example 90 to 95 percent argon with 10 to 5 percent CO2."],
              ["Mostly argon", "Spray transfer, for example 98 percent argon with 2 percent CO2 or oxygen."],
            ],
          },
          check: {
            question: "Which blend is typical for short-circuit transfer on carbon steel?",
            right: "75 percent argon with 25 percent carbon dioxide",
            wrong: ["100 percent helium", "98 percent argon with 2 percent oxygen", "100 percent oxygen"],
            why: "75 to 80 percent argon with 25 to 20 percent carbon dioxide is a common short-circuit blend that reduces spatter and improves the bead.",
          },
        },
        {
          heading: "Wire and gas work as a pair",
          key: "Choose the wire and the gas together, and keep the base metal clean.",
          body: `GMAW is a two-component process: it needs both a gas and a wire. The wire should not be chosen without thinking about the gas, because the gas can change the strength of the weld as well as its shape.

**Wire diameter.** GMAW wire is thin, from about 0.6 to 1.6 mm. The thickness of the material and the transfer mode decide which diameter is best. Large diameters cost less, feed better and carry more current. Small diameters help to avoid melt-through on thin material.

**Reading ER70S-3.** The letters and numbers describe the wire:

| Part | Meaning |
|---|---|
| E | Electrode, the part that carries the current |
| R | Rod: the same wire can be used as a filler rod for other processes |
| 70 | Minimum tensile strength of the weld metal, 70 thousand pounds per square inch (about 480 MPa) |
| S | Solid wire |
| 3 | The level of the deoxidizer alloys in the wire |

**Deoxidizers.** Manganese and silicon in the wire remove oxygen and nitrogen from the weld, which lowers the chance of porosity. More silicon also makes the pool more fluid, so the bead wets better and looks neater.

**Clean metal.** The more oxide, rust and mill scale on the base metal, the more deoxidizer the wire needs. Spray transfer gives its best results when the joint is free of oil, dirt, rust and mill scale.`,
          info: {
            kind: "checklist",
            title: "Choosing a wire and gas",
            items: [
              ["Thickness and position", "They set the wire diameter and the transfer mode."],
              ["Mode of transfer", "It guides the gas blend."],
              ["Surface condition", "Rust and mill scale need more deoxidizer in the wire."],
              ["Weld appearance", "More silicon gives a more fluid, flatter bead."],
            ],
          },
          check: {
            question: "What do manganese and silicon do in a GMAW wire?",
            right: "They act as deoxidizers, removing oxygen from the weld and lowering the chance of porosity",
            wrong: ["They make the wire softer to feed", "They make the weld spatter more", "They replace the shielding gas"],
            why: "Deoxidizers help to remove oxygen and nitrogen from the weld, reducing porosity.",
          },
        },
      ],
      example: {
        heading: "Choosing a gas for thin sheet",
        scenario: "You will weld thin carbon steel sheet in a low-heat mode and you want less spatter and a neat bead.",
        steps: [
          "Thin sheet means a low-heat mode, which is short-circuit transfer.",
          "Short-circuit transfer works well with 100 percent CO2 or with argon blends that hold about 20 to 25 percent CO2.",
          "To reduce spatter and improve appearance, pick the argon and CO2 blend rather than 100 percent CO2.",
          "Set the gas flow to what the exercise screen asks for, then weld.",
        ],
        takeaway: "Pick the gas to suit the transfer mode, and use argon blends to calm the arc.",
      },
      mistakes: [
        ["Thinking all shielding gases behave the same.", "Gases change penetration, spatter and bead shape. Match the gas to the transfer mode."],
        ["Thinking carbon dioxide is inert.", "It is reactive in the arc. It gives deep penetration but also more spatter."],
        ["Welding over rust and mill scale and expecting the same result.", "Clean the joint, or use a wire with more deoxidizer."],
      ],
      quiz: [
        q("Which statement about argon is true?", "It is inert and gives a deep, finger-like penetration", ["It reacts strongly with the weld pool", "It gives the broadest, shallowest penetration of all gases", "It cannot be mixed with other gases"], "Argon is inert, and argon-rich mixtures give a finger-like penetration into the base metal.", "shielding-gas", "understand"),
        q("Which effect do high levels of carbon dioxide have?", "Deep and broad penetration but more spatter", ["No change in the weld", "A weaker arc start", "Less penetration than argon"], "CO2 gives deep, broad penetration, and it tends to increase spatter.", "shielding-gas", "understand", "easy", "gas-effects"),
        q("What does a small oxygen addition to argon, 1 to 5 percent, mainly give?", "Good arc stability and a good bead appearance", ["More hydrogen in the weld", "A much colder arc", "A thicker slag layer"], "Small additions of oxygen with argon give good arc stability and excellent weld bead appearance.", "shielding-gas", "understand"),
        q("Which blend suits short-circuit transfer on carbon steel?", "80 percent argon with 20 percent CO2", ["98 percent argon with 2 percent oxygen only", "100 percent helium", "100 percent argon"], "75 to 80 percent argon with 25 to 20 percent CO2 are popular short-circuit blends.", "gas-selection", "apply"),
        q("Which flow range is typical for short-circuit transfer?", "12 to 17 litres per minute", ["2 to 4 litres per minute", "50 to 60 litres per minute", "No gas is needed"], "For short-circuit transfer the flow is usually 12 to 17 litres per minute (25 to 30 cubic feet per hour).", "gas-flow", "remember", "medium"),
        q("What does the \"R\" in ER70S-3 stand for?", "Rod, because the wire can also be used as a filler rod", ["Rust-resistant", "Reverse polarity", "Rolled"], "E means electrode, R means rod, 70 is the minimum tensile strength in thousands of pounds per square inch, S means solid and 3 is the alloy level.", "wire", "remember", "medium"),
        q("What does the \"70\" in ER70S-3 give?", "The minimum tensile strength of the weld metal, in thousands of pounds per square inch", ["The wire diameter", "The gas flow in litres per minute", "The maximum amperage"], "70 is the minimum as-welded tensile strength in ksi, about 480 MPa.", "wire", "understand", "medium"),
        q("Why are gas and wire chosen together?", "The gas can change the weld's shape and strength, so the pair must suit each other", ["Because the wire is made of gas", "Because the gas is used up by the wire", "Because the wire sets the polarity"], "GMAW is a two-component process, and the gas selection affects the mechanical properties and shape of the weld.", "wire", "understand", "medium"),
        q("What is true about welding over rust and mill scale?", "It needs a wire with more deoxidizer, or the joint should be cleaned", ["It improves penetration", "It has no effect on the weld", "It only matters for aluminium"], "The more oxide on the base metal, the more deoxidizer the wire needs. Spray transfer works best on clean joints.", "wire", "apply", "medium"),
      ],
      exercise: {
        title: "See how gas flow is checked",
        objective: "Complete one bead and notice how the gas flow setting appears on the screen and in your score.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Gas flow", "Match the value the screen asks for before you weld"],
          ["Settings", "The Settings mark should show a pass tick"],
        ],
        steps: [
          "Read the gas and filler named in the exercise summary before you start.",
          "Set the gas flow with control 6 until the gas setting on the screen is not red.",
          "Weld one bead and save the result.",
          "Look at the Settings mark: it considers the voltage, amperage, wire speed and gas that you selected.",
        ],
        checklist: ["The gas and filler shown in the exercise summary", "The Settings mark", "Your total score"],
      },
    },

    // -------------------------------------------------------------------------------------------
    {
      slug: "metal-transfer-modes",
      title: "Metal transfer modes",
      summary: "Short-circuit, globular, spray and pulsed spray: how metal crosses the arc, how hot each is, and where each is used.",
      objectives: ["Describe the four transfer modes in simple terms", "Match each mode to its heat, spatter level and typical use", "Say which modes can be used out of position"],
      searchQueries: ["short-circuit transfer globular transfer axial spray pulsed spray", "advantages and limitations of short-circuiting transfer", "pulsed spray transfer peak current background current"],
      sections: [
        {
          heading: "Short-circuit transfer",
          key: "The wire touches the pool again and again. Low heat, good for thin metal and all positions.",
          body: `In **short-circuit transfer** (GMAW-S) the wire dips into the weld pool, short-circuits the arc, and a droplet is squeezed off. Then the arc starts again. This can happen between 20 and 200 times every second.

- **Heat:** the lowest of the four modes.
- **Wire:** usually 0.6 to 1.1 mm.
- **Gas:** 100 percent CO2, or an argon blend with about 20 to 25 percent CO2.
- **Material:** thin sheet, typically 0.6 to 5.0 mm, and the open root of thicker joints.
- **Positions:** all positions, including flat, horizontal, vertical-up, vertical-down and overhead.
- **Extension (stick-out):** hold the wire about 10 to 12 mm beyond the contact tip.

**Strengths:** lower heat means less distortion, it handles poor fit-up well, and it is easy to use.

**Limits:** it is restricted to thin metal and open roots. Poor control of the procedure can cause incomplete fusion (also called cold lap or cold shut) and extra spatter.`,
          info: {
            kind: "key_facts",
            title: "Short-circuit at a glance",
            items: [
              ["Heat", "Lowest of the four modes."],
              ["Metal", "Thin sheet, typically 0.6 to 5.0 mm."],
              ["Positions", "All positions."],
              ["Watch for", "Incomplete fusion and spatter if the settings are wrong."],
            ],
          },
          check: {
            question: "Which transfer mode has the lowest heat input?",
            right: "Short-circuit transfer",
            wrong: ["Axial spray transfer", "Globular transfer", "All modes have the same heat input"],
            why: "Short-circuit transfer is the low heat input mode of GMAW.",
          },
        },
        {
          heading: "Globular transfer",
          key: "Large, uneven drops fall into the pool. High spatter, so it is rarely the best choice.",
          body: `In **globular transfer** large, irregular drops of molten wire grow at the tip of the electrode and fall into the pool with the help of gravity, now and then touching the pool and shorting the arc. The drops are bigger than the wire itself and can fall out of the path of the weld.

- It lies between short-circuit and spray, so the settings are above short-circuit and below spray.
- It is difficult to control, and **spatter is severe**.
- The bead is convex and the toes do not wet well.
- It is prone to incomplete fusion (cold lap or cold shut), which is costly to repair.

It can work at very high travel speeds with cheap gas and wire, but in industry it is being replaced by advanced modes such as pulsed spray. For a student it is mostly a mode to recognise and avoid.`,
          check: {
            question: "What is a typical problem of globular transfer?",
            right: "High spatter, so the clean-up is costly",
            wrong: ["It cannot weld steel", "It needs a vacuum chamber", "It produces no heat"],
            why: "Spatter is severe in globular transfer, and the bead shape is convex with poor wetting at the toes.",
          },
        },
        {
          heading: "Axial spray transfer",
          key: "A fine stream of droplets, high heat, a very fluid pool. Flat and horizontal only.",
          body: `In **axial spray transfer** a stream of small droplets crosses the arc along its axis. It is the high-energy mode.

- **Gas:** mostly argon: argon with 1 to 5 percent oxygen, or argon with up to 18 percent CO2.
- **Heat:** high. The pool is very fluid, which limits it to the **flat and horizontal positions**.
- **Material:** thicker material.
- **Extension (stick-out):** about 19 to 25 mm.
- **Strengths:** high deposition rate, very little spatter, excellent bead appearance and fusion, and wire efficiency of 98 percent or more.
- **Limits:** only flat and horizontal positions. The fume is higher and the arc is very bright and hot, so the welder and people nearby need extra protection. The gas costs more than 100 percent CO2. Outdoors, wind screens are needed.
- It gives its best results when the joint is free of oil, dirt, rust and mill scale.

For each wire diameter, spray begins when the current goes above a transition current.`,
          check: {
            question: "Why is axial spray limited to flat and horizontal positions?",
            right: "The weld pool is very fluid because of the high heat",
            wrong: ["The torch is too heavy", "The wire cannot be fed upward", "It uses no shielding gas"],
            why: "The high puddle fluidity restricts axial spray to the horizontal and flat welding positions.",
          },
        },
        {
          heading: "Pulsed spray transfer",
          key: "The current pulses high and low. About one droplet leaves per pulse, so it is spray-like with less heat.",
          body: `In **pulsed spray transfer** (GMAW-P) the welding current cycles between a high **peak current** and a low **background current**. During each peak, a single molten droplet leaves the wire and crosses the arc. The background current keeps the arc steady and sets most of the heat input.

- **Why it was made:** to control spatter and to stop the incomplete fusion common to globular and short-circuit transfer.
- **Heat:** the average current is lower than in axial spray, so it works on a wide range of thickness and can weld **out of position**.
- **Gas:** argon blends with a maximum of 18 percent CO2 on carbon steel.
- **Wire:** solid wire from about 0.8 to 1.6 mm.
- **Strengths:** little or no spatter, strong resistance to lack of fusion, excellent bead appearance, less distortion, and wire efficiency of 98 percent.
- **Limits:** the equipment costs more, the argon blends cost more, the welding is more complex, and the higher arc energy needs extra protection.

**Frequency** is how many times per second the pulse happens, and it rises in step with the wire feed speed.`,
          info: {
            kind: "comparison",
            title: "Four modes compared",
            items: [
              ["Short-circuit", "Lowest heat. Thin metal. All positions."],
              ["Globular", "Medium heat. High spatter. Mostly avoided."],
              ["Axial spray", "High heat. Thick metal. Flat and horizontal."],
              ["Pulsed spray", "Controlled heat. Low spatter. Out of position."],
            ],
          },
          check: {
            question: "What happens in pulsed spray transfer?",
            right: "The current alternates between a high peak and a low background, and about one droplet is released per pulse",
            wrong: ["The wire touches the pool 200 times a second", "The current stays constant and high", "No droplets cross the arc"],
            why: "Pulsed spray cycles between peak and background current. A single droplet is transferred at the peak.",
          },
        },
      ],
      example: {
        heading: "Choose a mode for the job",
        scenario: "You must weld thin sheet in the vertical position, and later a thick plate lying flat.",
        steps: [
          "Thin sheet in the vertical position needs low heat and all-position capability.",
          "That matches short-circuit transfer, or pulsed spray where the equipment allows it.",
          "The thick plate lying flat can take a lot of heat.",
          "That suits axial spray, which has high deposition and a fluid pool that is fine in the flat position.",
        ],
        takeaway: "Thin and out of position means low heat. Thick and flat means high heat.",
      },
      mistakes: [
        ["Using spray transfer for an overhead weld.", "Spray is for flat and horizontal positions. Use a low-heat mode for other positions."],
        ["Calling every droplet transfer \"spray\".", "Spray is a fine stream of small droplets. Globular is large, uneven drops."],
        ["Thinking more heat is always better.", "Too much heat on thin metal can burn through. Pick the mode to suit the thickness."],
      ],
      quiz: [
        q("What happens in short-circuit transfer?", "The wire touches the weld pool again and again, and a droplet transfers at each contact", ["A stream of tiny droplets crosses the arc", "Big drops fall by gravity only", "No metal is transferred"], "All the metal transfers while the wire is in physical contact with the pool.", "transfer-modes", "remember"),
        q("Which mode is best for thin sheet metal?", "Short-circuit transfer", ["Axial spray transfer", "Globular transfer", "Pulsed spray at its highest heat"], "Short-circuit transfer has low heat input, which makes it ideal for sheet metal thickness.", "transfer-modes", "apply"),
        q("Which mode gives large irregular drops and severe spatter?", "Globular transfer", ["Short-circuit transfer", "Axial spray transfer", "Pulsed spray transfer"], "Globular transfer is difficult to control and spatter is severe.", "transfer-modes", "remember"),
        q("In which positions can axial spray transfer be used?", "Flat and horizontal only", ["All positions including overhead", "Only vertical", "Only overhead"], "The high puddle fluidity restricts axial spray to the horizontal and flat positions.", "transfer-modes", "remember", "easy", "spray-position"),
        q("Which gas can produce axial spray on carbon steel? Choose all that apply.", ["Argon with 1 to 5 percent oxygen", "Argon with up to 18 percent CO2"], ["100 percent CO2", "100 percent oxygen"], "Axial spray needs mostly argon, with at most 18 percent CO2.", "transfer-modes", "understand", "medium"),
        q("What is special about pulsed spray transfer?", "The current alternates between a high peak and a low background level", ["The wire never melts", "It needs no shielding gas", "It always uses 100 percent CO2"], "GMAW-P cycles the current between a peak and a background level, and the peak transfers a droplet.", "transfer-modes", "understand"),
        q("Which mode was designed to cut spatter and avoid incomplete fusion while still welding out of position?", "Pulsed spray transfer", ["Globular transfer", "Axial spray transfer", "Plain short-circuit with 100 percent CO2"], "GMAW-P was developed to control spatter and to eliminate incomplete fusion defects.", "transfer-modes", "understand", "medium"),
        q("How much wire should stick out beyond the contact tip in short-circuit transfer?", "About 10 to 12 mm", ["About 19 to 25 mm", "About 50 mm", "Zero, the wire must touch the tip"], "In short-circuit semiautomatic welding the electrode extension should be held between about 10 and 12 mm.", "transfer-modes", "remember", "medium"),
        q("Why do axial spray and pulsed spray need extra protection for the welder?", "The arc is very bright and the radiated heat is high", ["They make no sound", "They use no electrical current", "They are always used indoors only"], "The higher radiated heat and a very bright arc require extra protection for the welder and bystanders.", "transfer-modes", "understand", "medium"),
      ],
      exercise: {
        title: "Compare your results at default settings",
        objective: "Complete one bead and use the explorer to say which transfer mode your exercise matches.",
        setup: { joint: FOLLOW_EXERCISE, position: FOLLOW_EXERCISE, material: AS_SHOWN, thickness: AS_SHOWN, filler: AS_SHOWN, gas: AS_SHOWN, difficulty_level: "Beginner, the default level", number_of_passes: "1" },
        targets: [
          ["Settings", "Leave the default values, they are set for beginners"],
          ["Total score", "Finish and save"],
        ],
        steps: [
          "Read the exercise summary: note the thickness, the gas and the position.",
          "Use the Metal transfer explorer in this module to decide which mode fits that thickness and position.",
          "Weld the pass with the default values and save the result.",
          "If your exercise lets you choose a transfer mode, compare it with your choice.",
        ],
        checklist: ["Thickness, gas and position from the exercise summary", "The mode you expect and why", "Your total score"],
      },
    },
  ],
};
