/**
 * Built-in questionnaires for the pilot study, with scoring.
 *   sus      : System Usability Scale (10 items, 1 to 5)
 *   nasa_tlx : NASA Task Load Index, raw version (6 sliders, 0 to 100)
 *   imi      : Intrinsic Motivation Inventory, short form (5 subscales, 1 to 7)
 *   needs    : need satisfaction: competence, autonomy, relatedness (1 to 7)
 * The teacher decides when each one is shown (Settings > Surveys).
 * Item wording for the IMI and the need-satisfaction scale is a short adaptation written for this study.
 */

export interface SurveyItem {
  id: string;
  text: string;
  subscale?: string;
  reverse?: boolean;
}

export interface SurveyDef {
  key: "sus" | "nasa_tlx" | "imi" | "needs";
  title: string;
  intro: string;
  scale: { min: number; max: number; step: number; minLabel: string; maxLabel: string };
  items: SurveyItem[];
}

export const SUS: SurveyDef = {
  key: "sus",
  title: "System Usability Scale",
  intro: "Think about the learning app (lessons, quizzes, uploads and the tutor). How much do you agree with each statement?",
  scale: { min: 1, max: 5, step: 1, minLabel: "Strongly disagree", maxLabel: "Strongly agree" },
  items: [
    { id: "sus1", text: "I think that I would like to use this app frequently." },
    { id: "sus2", text: "I found the app unnecessarily complex." },
    { id: "sus3", text: "I thought the app was easy to use." },
    { id: "sus4", text: "I think that I would need the support of a technical person to be able to use this app." },
    { id: "sus5", text: "I found the various functions in this app were well integrated." },
    { id: "sus6", text: "I thought there was too much inconsistency in this app." },
    { id: "sus7", text: "I would imagine that most people would learn to use this app very quickly." },
    { id: "sus8", text: "I found the app very cumbersome to use." },
    { id: "sus9", text: "I felt very confident using the app." },
    { id: "sus10", text: "I needed to learn a lot of things before I could get going with this app." },
  ],
};

export const NASA_TLX: SurveyDef = {
  key: "nasa_tlx",
  title: "NASA Task Load Index",
  intro: "Think about the whole learning activity: learning with the app and practising on the simulator. Move each slider to show how it felt.",
  scale: { min: 0, max: 100, step: 5, minLabel: "Very low", maxLabel: "Very high" },
  items: [
    { id: "tlx_mental", subscale: "mental_demand", text: "Mental demand: how much thinking and deciding did the activity need?" },
    { id: "tlx_physical", subscale: "physical_demand", text: "Physical demand: how much physical effort did the activity need?" },
    { id: "tlx_temporal", subscale: "temporal_demand", text: "Time pressure: how hurried or rushed did you feel?" },
    { id: "tlx_performance", subscale: "performance", reverse: true, text: "Performance: how successful were you in doing what you were asked to do? (Very low means you were not successful.)" },
    { id: "tlx_effort", subscale: "effort", text: "Effort: how hard did you have to work to reach your level of performance?" },
    { id: "tlx_frustration", subscale: "frustration", text: "Frustration: how insecure, discouraged, irritated or stressed did you feel?" },
  ],
};

export const IMI: SurveyDef = {
  key: "imi",
  title: "Intrinsic Motivation Inventory",
  intro: "Think about learning with the app and practising on the simulator. How true is each statement for you?",
  scale: { min: 1, max: 7, step: 1, minLabel: "Not at all true", maxLabel: "Very true" },
  items: [
    { id: "imi1", subscale: "interest_enjoyment", text: "I enjoyed learning this way very much." },
    { id: "imi2", subscale: "interest_enjoyment", text: "Using the app and the simulator was fun." },
    { id: "imi3", subscale: "interest_enjoyment", reverse: true, text: "I thought this was boring." },
    { id: "imi4", subscale: "interest_enjoyment", text: "The activities held my attention." },
    { id: "imi5", subscale: "interest_enjoyment", text: "I would describe this way of learning as very interesting." },
    { id: "imi6", subscale: "perceived_competence", text: "I think I am pretty good at the simulator exercises." },
    { id: "imi7", subscale: "perceived_competence", text: "I am satisfied with my performance on the exercises." },
    { id: "imi8", subscale: "perceived_competence", text: "After practising for a while, I felt fairly skilled." },
    { id: "imi9", subscale: "perceived_competence", reverse: true, text: "I could not do the exercises very well." },
    { id: "imi10", subscale: "effort_importance", text: "I put a lot of effort into the activities." },
    { id: "imi11", subscale: "effort_importance", text: "I tried very hard to do well." },
    { id: "imi12", subscale: "effort_importance", text: "It was important to me to do well." },
    { id: "imi13", subscale: "effort_importance", reverse: true, text: "I did not put much energy into this." },
    { id: "imi14", subscale: "pressure_tension", text: "I felt tense while doing the activities." },
    { id: "imi15", subscale: "pressure_tension", text: "I felt pressured." },
    { id: "imi16", subscale: "pressure_tension", reverse: true, text: "I was relaxed while doing the activities." },
    { id: "imi17", subscale: "pressure_tension", text: "I was anxious while working on the tasks." },
    { id: "imi18", subscale: "value_usefulness", text: "I believe this way of learning could be of value to me." },
    { id: "imi19", subscale: "value_usefulness", text: "I think the activities are useful for learning welding." },
    { id: "imi20", subscale: "value_usefulness", text: "I would be willing to do this again because it has value for me." },
    { id: "imi21", subscale: "value_usefulness", text: "I think doing these activities can help me learn." },
  ],
};

export const NEEDS: SurveyDef = {
  key: "needs",
  title: "Need satisfaction",
  intro: "Think about the last few weeks of learning with the app. How true is each statement for you?",
  scale: { min: 1, max: 7, step: 1, minLabel: "Not at all true", maxLabel: "Very true" },
  items: [
    { id: "need_c1", subscale: "competence", text: "I felt capable of doing well in this course." },
    { id: "need_c2", subscale: "competence", text: "I felt that I was getting better at welding." },
    { id: "need_c3", subscale: "competence", text: "The feedback helped me feel that I could improve." },
    { id: "need_a1", subscale: "autonomy", text: "I felt free to choose what to do next." },
    { id: "need_a2", subscale: "autonomy", text: "I felt that my choices mattered in how I learned." },
    { id: "need_a3", subscale: "autonomy", reverse: true, text: "I felt pushed to do things I did not want to do." },
    { id: "need_r1", subscale: "relatedness", text: "I felt supported by the tutor and my teacher." },
    { id: "need_r2", subscale: "relatedness", text: "I felt that I was not alone in learning this." },
    { id: "need_r3", subscale: "relatedness", text: "I felt connected to the people guiding my learning." },
  ],
};

export const SURVEYS: Record<string, SurveyDef> = { sus: SUS, nasa_tlx: NASA_TLX, imi: IMI, needs: NEEDS };

const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : 0);

/** Validates that every item has an answer inside the scale. Returns an error message or null. */
export function validateResponses(def: SurveyDef, responses: Record<string, number>): string | null {
  for (const item of def.items) {
    const v = responses[item.id];
    if (typeof v !== "number" || Number.isNaN(v) || v < def.scale.min || v > def.scale.max) return `Please answer every question (missing: ${item.id}).`;
  }
  return null;
}

/** Computes the scores of a finished survey. Item level answers are stored separately. */
export function scoreSurvey(def: SurveyDef, responses: Record<string, number>): Record<string, number> {
  if (def.key === "sus") {
    const sum = def.items.reduce((s, item, i) => {
      const v = responses[item.id];
      return s + (i % 2 === 0 ? v - 1 : 5 - v); // odd statements are positive, even ones negative
    }, 0);
    return { sus: sum * 2.5 };
  }
  if (def.key === "nasa_tlx") {
    const out: Record<string, number> = {};
    // In the TLX every subscale is a workload: higher means worse. Our "performance" question is worded
    // so that a high answer means success, so it is flipped (100 - answer) before it is averaged.
    const workload = (i: SurveyItem) => (i.reverse ? def.scale.max + def.scale.min - responses[i.id] : responses[i.id]);
    for (const item of def.items) out[item.subscale!] = workload(item);
    out.raw_tlx = mean(def.items.map(workload));
    return out;
  }
  // IMI and need satisfaction: mean per subscale after reversing negatively worded items.
  const groups = new Map<string, number[]>();
  for (const item of def.items) {
    const raw = responses[item.id];
    const v = item.reverse ? def.scale.min + def.scale.max - raw : raw;
    groups.set(item.subscale!, [...(groups.get(item.subscale!) ?? []), v]);
  }
  const out: Record<string, number> = {};
  for (const [k, vals] of groups) out[k] = mean(vals);
  return out;
}
