import { z } from "zod";
import { admin } from "@/lib/supabase/admin";
import { llmJson, asData, DATA_RULE, LLMError } from "@/lib/llm";
import { retrieveMany, formatPassages } from "@/lib/retrieve";
import { stripLabels, leaksSource } from "@/lib/course/normalize";
import { PARAM_KEYS, PARAM_LABELS, flatten, weakestParam, type ResultValues } from "@/lib/results/types";

/**
 * Short, specific AI feedback after each confirmed submission:
 * what went well, the single biggest weakness, the likely cause, one corrective action,
 * what to practise next, and a goal for the next attempt. No citations or source names.
 *
 * Causes and corrective actions may only come from the knowledge base. A second call checks the
 * text; if that fails, a plain template built only from the student's own numbers is used instead.
 */

export interface Feedback {
  went_well: string;
  biggest_weakness: string;
  likely_cause: string;
  corrective_action: string;
  practise_next: string;
  next_goal: string;
  weakness_topic: string | null;
  grounded: boolean;
  fallback: boolean;
}

const FeedbackSchema = z.object({
  went_well: z.string(),
  biggest_weakness: z.string(),
  likely_cause: z.string(),
  corrective_action: z.string(),
  practise_next: z.string(),
  next_goal: z.string(),
  weakness_topic: z.string().nullable().describe("one tag from the topic list that best matches the weakness, or null"),
});

const CheckSchema = z.object({ grounded: z.boolean(), unsupported_claims: z.array(z.string()) });

function describe(v: ResultValues): string {
  const f = flatten(v);
  const lines = [`Total score: ${f.total_score ?? "unknown"} out of 100`];
  for (const k of PARAM_KEYS) {
    const p = v.technique[k];
    lines.push(`${PARAM_LABELS[k]}: score ${p.score ?? "unknown"}${p.average != null ? `, average ${p.average}` : ""}${p.min != null && p.max != null ? `, range ${p.min} to ${p.max}` : ""}${p.failed ? " (shown in red, failed)" : ""}`);
  }
  if (v.amperage.value != null || v.amperage.score != null) lines.push(`Amperage: value ${v.amperage.value ?? "unknown"}, score ${v.amperage.score ?? "unknown"}`);
  for (const d of ["porosity", "spatter", "inclusion"] as const) {
    const x = v.defects[d];
    if (x.flagged != null) lines.push(`${d}: ${x.flagged ? "flagged" : "clear"}${x.score != null ? `, score ${x.score}` : ""}`);
  }
  return lines.join("\n");
}

/** A safe, numbers-only fallback used when the AI text cannot be verified. */
export function templateFeedback(values: ResultValues, previous: ResultValues | null, passing: number): Feedback {
  const weak = weakestParam(values);
  const total = values.total_score;
  const prevTotal = previous?.total_score ?? null;
  const best = [...PARAM_KEYS].map((k) => ({ k, s: values.technique[k].score })).filter((x): x is { k: (typeof PARAM_KEYS)[number]; s: number } => x.s != null).sort((a, b) => b.s - a.s)[0];
  return {
    went_well: best ? `Your ${PARAM_LABELS[best.k].toLowerCase()} score was your strongest at ${best.s}.` : "You completed the exercise and saved your result. That is the first step to improving.",
    biggest_weakness: weak ? `Your ${PARAM_LABELS[weak.key].toLowerCase()} score was the lowest at ${weak.score}.` : "Some scores could not be read, so no single weakness stands out yet.",
    likely_cause: "Ask the tutor what usually affects this score, and it will explain it in welding terms.",
    corrective_action: weak ? `On your next attempt, pay close attention to ${PARAM_LABELS[weak.key].toLowerCase()} from the start of the pass.` : "Check each parameter on the Analysis screen before you start the next attempt.",
    practise_next: weak ? `Repeat the exercise and aim to raise your ${PARAM_LABELS[weak.key].toLowerCase()} score.` : "Repeat the exercise and compare the results.",
    next_goal: prevTotal != null && total != null ? `Beat your last total of ${prevTotal}.` : total != null && total < passing ? `Aim for a total of ${passing} or more.` : "Match or beat your total score.",
    weakness_topic: null,
    grounded: true,
    fallback: true,
  };
}

export async function generateFeedback(args: {
  studentId: string;
  values: ResultValues;
  previous: ResultValues | null;
  exerciseTitle: string;
  targets: { parameter: string; target: string }[];
  passing: number;
  personalBest: boolean;
}): Promise<Feedback> {
  const { values, previous } = args;
  const weak = weakestParam(values);
  const db = admin();

  try {
    const query = weak
      ? `${PARAM_LABELS[weak.key]} too high too low effect on weld cause correction GMAW technique`
      : "GMAW technique common mistakes causes and corrections";
    const passages = await retrieveMany([query, weak ? `${PARAM_LABELS[weak.key]} ${args.exerciseTitle}` : args.exerciseTitle], 5, 8);

    const { data: tags } = await db.from("quiz_questions").select("topic_tag").eq("pool", "unit").eq("grounded", true).not("topic_tag", "is", null).limit(400);
    const topicList = [...new Set((tags ?? []).map((t) => t.topic_tag as string))].slice(0, 60);

    const draft = await llmJson(
      {
        purpose: "result_feedback",
        studentId: args.studentId,
        effort: "medium",
        maxTokens: 3000,
        system: `You are a warm, specific welding coach for a student practising GMAW on the AT Weldsim simulator. You write short feedback on one result.

Write six short pieces, each one or two plain sentences:
- went_well: something real that went well, from the numbers.
- biggest_weakness: the single lowest-scoring technique parameter, with its score. Explain in a few words what the parameter means in welding (for example: "Arc length here means how far the wire tip sits from the work.").
- likely_cause: the likely cause in welding terms. Use ONLY the reference passages. If they do not say, write that the tutor can help explain it.
- corrective_action: ONE concrete thing to do differently next time. Use ONLY the reference passages for technique advice.
- practise_next: what to practise next.
- next_goal: a small, specific goal for the next attempt, such as beating their last total or raising the weakest score. Use only numbers from the data.
Also pick weakness_topic from the topic list, or null.

Style: encouraging and specific, focused on improvement, never shaming or controlling. No citations, no document names, no emojis. Do not invent numbers or settings. ${DATA_RULE}`,
        user: `Exercise: ${args.exerciseTitle}
Pass mark for the total score: ${args.passing}
${args.personalBest ? "This is the student's personal best so far.\n" : ""}
${asData("this result", describe(values))}
${previous ? asData("previous result", describe(previous)) : "This is the first attempt."}
${args.targets.length ? asData("exercise targets", args.targets.map((t) => `${t.parameter}: ${t.target}`).join("\n")) : ""}
Topic list: ${topicList.join(", ")}

Reference passages:
${asData("reference passages", formatPassages(passages))}`,
      },
      FeedbackSchema,
    );

    const clean = {
      went_well: stripLabels(draft.went_well),
      biggest_weakness: stripLabels(draft.biggest_weakness),
      likely_cause: stripLabels(draft.likely_cause),
      corrective_action: stripLabels(draft.corrective_action),
      practise_next: stripLabels(draft.practise_next),
      next_goal: stripLabels(draft.next_goal),
    };
    const joined = Object.values(clean).join("\n");
    if (leaksSource(joined)) return templateFeedback(values, previous, args.passing);

    const check = await llmJson(
      {
        purpose: "result_feedback_verify",
        studentId: args.studentId,
        effort: "low",
        maxTokens: 2000,
        system: `You are a strict fact checker. Check the FEEDBACK for a welding student. Claims about the student's own numbers must match the RESULT data. Claims about causes, effects and technique must be supported by the reference passages. Ignore encouragement. Return grounded=true only if no claim is unsupported. ${DATA_RULE}`,
        user: `${asData("feedback", joined)}\n${asData("result data", describe(values) + (previous ? "\nPrevious total: " + previous.total_score : ""))}\n${asData("reference passages", formatPassages(passages))}`,
      },
      CheckSchema,
    );
    if (!check.grounded) return templateFeedback(values, previous, args.passing);

    const topic = draft.weakness_topic && topicList.includes(draft.weakness_topic) ? draft.weakness_topic : null;
    return { ...clean, weakness_topic: topic, grounded: true, fallback: false };
  } catch (e) {
    if (e instanceof LLMError) return templateFeedback(values, previous, args.passing);
    throw e;
  }
}
