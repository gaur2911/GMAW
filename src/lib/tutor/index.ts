import { z } from "zod";
import { admin } from "@/lib/supabase/admin";
import { env } from "@/lib/env";
import { llmJson, asData, DATA_RULE, LLMError } from "@/lib/llm";
import { retrieveMany, formatPassages, type Passage } from "@/lib/retrieve";
import { withinTokenBudget } from "@/lib/ratelimit";
import { BLOOM } from "@/lib/course/schemas";
import { stripLabels, leaksSource } from "@/lib/course/normalize";
import { cleanDiagramIds, diagramCatalogForPrompt } from "@/lib/diagrams/catalog";
import { flatten, PARAM_KEYS, PARAM_LABELS, type ResultValues } from "@/lib/results/types";
import { logEvent } from "@/lib/events";
import { awardCuriosity, awardDailyPractice, evaluateBadges } from "@/lib/gamification";

/**
 * The AI tutor (retrieval-augmented).
 *
 * For each student message:
 *   1. Quick checks: credential requests and administrator procedures get a fixed reply.
 *   2. A small classification call tags the question (Bloom level, conceptual or factual,
 *      whether the student wants the full explanation) and rewrites it as a standalone query.
 *   3. Hybrid retrieval finds the best 8 passages.
 *   4. The model answers ONLY from those passages (hint first for conceptual questions).
 *   5. A second call checks every claim against the passages. One stricter retry is allowed.
 *      If it still fails, the student gets the "not in course material" reply and the
 *      question is logged for the teacher.
 *   6. Sources, grounding flag, Bloom tag and timing are stored for the teacher only.
 *      Students never see sources, document names or page numbers.
 */

export const NOT_IN_MATERIAL = "I don't have that in the course material yet. I've noted your question for your teacher.";
const ASK_TECHNICIAN = "That is an administrator task, so please ask your teacher or technician. I'm happy to help with how to use the simulator for your exercises.";
const NO_CREDENTIALS = "I can't share passwords or login details. Please ask your teacher or technician.";
const OFF_TOPIC = "I can help with GMAW welding, the AT Weldsim machine and your course. Ask me something about those and I'll do my best.";
const ABUSE = "Let's keep things respectful. I'm here to help with welding and your course, so feel free to ask me a question about those.";
const GREETING = "Hello! I'm your welding tutor. Ask me about GMAW, the AT Weldsim, or what your latest result means, and I'll help you work it out.";

const CREDENTIAL_PATTERN =
  /\b(password|passcode|passwd|pin code|login (?:details|credentials)|admin(?:istrator)?\s*(?:password|code|login|credentials|access)|api key|secret key)\b/i;
const EXPLAIN_PATTERN = /\b(explain|tell me|just tell|give me the answer|show me the answer|i (?:don'?t|do not) know|no idea|i give up)\b/i;

export const CLASSIFY_SYSTEM = `You classify a message a student sent to a welding tutor in a GMAW (MIG/MAG) learning app. Categories: welding_question (about welding, GMAW, the AT Weldsim, safety, or what topics this course covers), quiz_help (asks about a quiz or test question), result_help (asks about their own simulator scores), admin_procedure (administrator-only machine procedures such as calibration, hard reset, configuration), credentials (passwords or logins), off_topic, abuse, greeting. Also give the Bloom level of the question (remember, understand, apply, analyse, evaluate, create). ${DATA_RULE} For search_terms, think about which words the lesson text would use, not the student's wording. Never use welding, weld, GMAW, MIG or MAG as search terms, because every lesson contains them; choose the more specific words. For example, "what is welding" gives: welding, joins, metals, heating, arc, GMAW. For a question about what the course contains, give: course, modules, units, topics, covers.`;

export const ClassifySchema = z.object({
  category: z.enum(["welding_question", "quiz_help", "result_help", "admin_procedure", "credentials", "off_topic", "abuse", "greeting"]),
  bloom: z.enum(BLOOM),
  conceptual: z.boolean().describe("true when the question tests understanding (why, how does it change, compare); false for a plain fact lookup"),
  wants_full_explanation: z.boolean().describe("true when the student asks to be told the answer or explanation, or says they give up or do not know"),
  standalone_query: z.string().describe("the question rewritten so it makes sense without the conversation"),
  search_terms: z
    .array(z.string())
    .describe("4 to 8 single technical words that a lesson answering this question would contain, for the search engine"),
});

const AnswerSchema = z.object({
  status: z.enum(["answered", "insufficient"]),
  mode: z.enum(["direct", "hint", "explanation"]),
  answer_md: z.string(),
  prediction_question: z.string().nullable(),
  diagram_ids: z.array(z.string()),
});

const GroundSchema = z.object({
  grounded: z.boolean(),
  unsupported_claims: z.array(z.string()),
});

const TUTOR_SYSTEM = `You are a friendly welding tutor inside a learning app. The students are undergraduate mechanical engineering students practising gas metal arc welding (GMAW) on the AT Weldsim augmented reality simulator.

FACTS
- Answer facts about welding, GMAW, the AT Weldsim machine and safety ONLY from the reference passages. If the passages do not contain enough to answer, set status to "insufficient" and leave answer_md empty. Never use outside knowledge for facts, numbers or procedures, and never guess.
- Never reveal where information comes from: no document names, pages, "according to ..." and no labels such as [P1].
- Never state passwords, PINs or login details. Never explain administrator-only machine procedures such as calibration, hard reset or configuration menus: tell the student to ask their teacher or technician.
- Do not give instructions for real (non-simulator) welding beyond what the passages say. Mention machine and electrical safety when it is relevant.
- ${DATA_RULE}

TEACHING STYLE
- Hint first for conceptual questions: if question_style is "conceptual", wants_full_explanation is "no" and hint_already_given is "no", use mode "hint": write a short hint or one guiding question (at most 60 words) and invite the student to try, or to say "explain" for the full answer.
- If wants_full_explanation is "yes" or hint_already_given is "yes", use mode "explanation": a clear explanation in plain language, under 130 words unless the question needs more.
- Plain fact lookups (for example what a button does) use mode "direct": answer straight away in 1 to 3 sentences.
- For questions that look like a quiz or exercise question, never just hand over the answer on the first ask. Guide with a hint.
- When it fits, add one short prediction_question (for example: "What do you think happens to penetration if travel speed is too high?") for the student to think about. Otherwise set it to null.
- If the student's own latest simulator scores are provided, use them to make the explanation specific to them. Treat those numbers as facts about the student.
- Be encouraging and specific. Never shame the student, never use controlling language such as "you must" or "you should have". No emojis.
- You may choose at most one diagram id from the catalogue if it clearly helps. Otherwise return an empty list.

Reply in simple Markdown (short paragraphs or a short bullet list). No headings, no links, no images.`;

export interface TutorInput {
  studentId: string;
  text: string;
  conversationId?: string | null;
  unitId?: string | null;
}

export interface TutorOutput {
  conversationId: string;
  messageId: string;
  text: string;
  diagramIds: string[];
  unanswered: boolean;
}

export class TutorUnavailable extends Error {}

/**
 * Finds the best 8 passages. Two searches are run and their best results are interleaved:
 *   - the student's question as it is, and
 *   - the question plus search terms, the words a lesson would use (for example "joins, metals, arc" for "what is
 *     welding"), so a short question is not outranked by chunks that merely repeat one word of it.
 * Using both keeps what either one finds on its own.
 */
export async function findPassages(standalone: string, searchTerms: string[], unitTitle: string | null): Promise<Passage[]> {
  const expanded = `${standalone} ${searchTerms.join(" ")}`.trim();
  const plain = await retrieveMany(unitTitle ? [standalone, `${unitTitle}: ${standalone}`] : [standalone], 8, 8);
  const steered = await retrieveMany(unitTitle ? [expanded, `${unitTitle}: ${expanded}`] : [expanded], 8, 8);
  const out: Passage[] = [];
  const seen = new Set<string>();
  for (let i = 0; out.length < 8 && (i < plain.length || i < steered.length); i++) {
    for (const p of [steered[i], plain[i]]) {
      if (p && !seen.has(p.chunk_id) && out.length < 8) {
        seen.add(p.chunk_id);
        out.push(p);
      }
    }
  }
  return out;
}

async function latestResultSummary(studentId: string): Promise<string | null> {
  const { data } = await admin()
    .from("extracted_results")
    .select("final_values, created_at")
    .eq("student_id", studentId)
    .eq("student_confirmed", true)
    .order("created_at", { ascending: false })
    .limit(1);
  const row = data?.[0];
  if (!row?.final_values) return null;
  const v = row.final_values as ResultValues;
  const flat = flatten(v);
  const parts = [`total score ${flat.total_score ?? "unknown"} out of 100`];
  for (const k of PARAM_KEYS) {
    const s = flat[`${k}_score`];
    if (s != null) parts.push(`${PARAM_LABELS[k].toLowerCase()} score ${s}`);
  }
  return parts.join(", ");
}

async function ensureConversation(studentId: string, conversationId: string | null | undefined, unitId: string | null) {
  const db = admin();
  if (conversationId) {
    const { data } = await db.from("tutor_conversations").select("id").eq("id", conversationId).eq("student_id", studentId).maybeSingle();
    if (data) return data.id as string;
  }
  const { data, error } = await db.from("tutor_conversations").insert({ student_id: studentId, unit_id: unitId }).select("id").single();
  if (error) throw new Error(error.message);
  return data.id as string;
}

async function verifyGrounded(answer: string, passages: Passage[], studentData: string | null, studentId: string) {
  if (leaksSource(answer)) return { grounded: false, unsupported_claims: ["The answer mentions a source."] };
  return llmJson(
    {
      purpose: "tutor_verify",
      studentId,
      effort: "low",
      maxTokens: 3000,
      system: `You are a strict fact checker. You receive an ANSWER written for a welding student and the reference passages it must be based on.
Check every factual claim about welding, GMAW, the AT Weldsim machine and safety. A claim is supported only if the passages state it or clearly imply it. Ignore encouragement, questions to the student, and teaching framing. Statements about the student's own scores are supported by the STUDENT DATA when it is provided.
Return grounded=true only if no claim is unsupported. List each unsupported claim briefly. ${DATA_RULE}`,
      user: `${asData("answer", answer)}\n\n${studentData ? asData("student data", studentData) + "\n\n" : ""}${asData("reference passages", formatPassages(passages))}`,
    },
    GroundSchema,
  );
}

export async function handleTutorMessage(input: TutorInput): Promise<TutorOutput> {
  const started = Date.now();
  const db = admin();
  const text = input.text.trim().slice(0, 1200);
  const studentId = input.studentId;

  // Unit context: only units of the active course count.
  let unit: { title: string; objectives: string[] } | null = null;
  if (input.unitId) {
    const { getUnit } = await import("@/lib/progress");
    const u = await getUnit(input.unitId);
    if (u) unit = { title: u.title, objectives: u.objectives };
  }

  const conversationId = await ensureConversation(studentId, input.conversationId, input.unitId ?? null);

  // History (before this message) and follow-up bookkeeping.
  const { data: historyRows } = await db
    .from("tutor_messages")
    .select("id, role, text, created_at")
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(8);
  const history = (historyRows ?? []).reverse();
  const lastTutor = [...history].reverse().find((m) => m.role === "tutor");
  let hintAlreadyGiven = false;
  if (lastTutor) {
    const { data: meta } = await db.from("tutor_message_meta").select("mode").eq("message_id", lastTutor.id).maybeSingle();
    hintAlreadyGiven = meta?.mode === "hint";
    await db.from("tutor_message_meta").update({ followed_up: true }).eq("message_id", lastTutor.id);
  }

  const { data: studentMsg, error: smErr } = await db
    .from("tutor_messages")
    .insert({ conversation_id: conversationId, student_id: studentId, role: "student", text })
    .select("id")
    .single();
  if (smErr) throw new Error(smErr.message);
  await logEvent(studentId, "tutor_question", { conversation_id: conversationId, length: text.length, unit_id: input.unitId ?? null });

  // Stores a finished tutor reply (and the teacher-only audit record).
  const reply = async (
    replyText: string,
    meta: {
      category: string | null;
      mode: string;
      bloom: string | null;
      grounded: boolean | null;
      chunkIds: string[];
      unanswered: boolean;
      diagramIds?: string[];
      unansweredReason?: string;
    },
  ): Promise<TutorOutput> => {
    const { data: msg, error } = await db
      .from("tutor_messages")
      .insert({ conversation_id: conversationId, student_id: studentId, role: "tutor", text: replyText, diagram_ids: meta.diagramIds ?? [] })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    await db.from("tutor_message_meta").insert({
      message_id: msg.id,
      student_id: studentId,
      retrieved_chunk_ids: meta.chunkIds,
      grounded_flag: meta.grounded,
      bloom_level: meta.bloom,
      category: meta.category,
      mode: meta.mode,
      flagged_unanswered: meta.unanswered,
      response_ms: Date.now() - started,
      model: env.model,
    });
    if (meta.unanswered) {
      await db.from("unanswered_questions").insert({ student_id: studentId, message_id: studentMsg.id, question: text, reason: meta.unansweredReason ?? "not covered" });
    }
    await db.from("tutor_conversations").update({ updated_at: new Date().toISOString() }).eq("id", conversationId);
    await logEvent(studentId, "tutor_answer", { conversation_id: conversationId, grounded: meta.grounded, bloom: meta.bloom, mode: meta.mode, unanswered: meta.unanswered });
    await awardDailyPractice(studentId);
    if (!meta.unanswered) await awardCuriosity(studentId, meta.bloom);
    await evaluateBadges(studentId);
    return { conversationId, messageId: msg.id as string, text: replyText, diagramIds: meta.diagramIds ?? [], unanswered: meta.unanswered };
  };

  // 1. Credentials never reach the model.
  if (CREDENTIAL_PATTERN.test(text)) {
    return reply(NO_CREDENTIALS, { category: "credentials", mode: "canned", bloom: null, grounded: null, chunkIds: [], unanswered: false });
  }

  if (!(await withinTokenBudget(studentId))) {
    throw new TutorUnavailable("You have reached today's tutor limit. It resets within 24 hours, and your teacher can see your question history.");
  }

  try {
    // 2. Classify and rewrite.
    const convoText = history.slice(-4).map((m) => `${m.role === "student" ? "Student" : "Tutor"}: ${m.text}`).join("\n");
    const cls = await llmJson(
      {
        purpose: "tutor_classify",
        studentId,
        model: env.fastModel,
        effort: "low",
        maxTokens: 1500,
        system: CLASSIFY_SYSTEM,
        user: `${convoText ? asData("recent conversation", convoText) + "\n\n" : ""}${asData("new student message", text)}`,
      },
      ClassifySchema,
    );

    const base = { bloom: cls.bloom as string, grounded: null, chunkIds: [] as string[], unanswered: false };
    if (cls.category === "credentials") return reply(NO_CREDENTIALS, { ...base, category: cls.category, mode: "canned" });
    if (cls.category === "admin_procedure") return reply(ASK_TECHNICIAN, { ...base, category: cls.category, mode: "canned" });
    if (cls.category === "off_topic") return reply(OFF_TOPIC, { ...base, category: cls.category, mode: "canned" });
    if (cls.category === "abuse") return reply(ABUSE, { ...base, category: cls.category, mode: "canned" });
    if (cls.category === "greeting") return reply(GREETING, { ...base, category: cls.category, mode: "canned" });

    // 3. Retrieve with the question, the conversation (through the rewrite) and the unit as context.
    const standalone = cls.standalone_query || text;
    const passages = await findPassages(standalone, cls.search_terms ?? [], unit?.title ?? null);
    const chunkIds = passages.map((p) => p.chunk_id);
    if (passages.length === 0) {
      return reply(NOT_IN_MATERIAL, { ...base, category: cls.category, mode: "refusal", grounded: null, chunkIds, unanswered: true, unansweredReason: "no matching passages" });
    }

    const studentData = await latestResultSummary(studentId);
    const wantsFull = cls.wants_full_explanation || EXPLAIN_PATTERN.test(text);

    const askModel = async (stricter: string | null) =>
      llmJson(
        {
          purpose: "tutor_answer",
          studentId,
          effort: "medium",
          maxTokens: 4000,
          system: TUTOR_SYSTEM,
          history: history
            .slice(-6)
            .filter((m, i, arr) => !(i === 0 && m.role === "tutor" && arr.length > 0))
            .map((m) => ({ role: m.role === "student" ? ("user" as const) : ("assistant" as const), content: m.text })),
          user: `${asData("student message", text)}

question_style: ${cls.conceptual ? "conceptual" : "factual"}
wants_full_explanation: ${wantsFull ? "yes" : "no"}
hint_already_given: ${hintAlreadyGiven ? "yes" : "no"}
${unit ? `Current unit: ${unit.title}\n` : ""}${studentData ? asData("student latest simulator result", studentData) + "\n" : ""}
Available diagrams:
${diagramCatalogForPrompt()}

Reference passages:
${asData("reference passages", formatPassages(passages))}
${stricter ? `\nSTRICTER INSTRUCTION: A fact checker found claims in your previous answer that the passages do not support:\n${stricter}\nRemove them. Use only statements the passages directly support. If nothing useful is left, set status to "insufficient".` : ""}`,
        },
        AnswerSchema,
      );

    const compose = (a: z.infer<typeof AnswerSchema>) => {
      const body = stripLabels(a.answer_md);
      const q = a.prediction_question ? stripLabels(a.prediction_question) : "";
      return q ? `${body}\n\n${q}` : body;
    };

    // 4 and 5. Answer, verify, retry once with stricter rules.
    let answer = await askModel(null);
    let verdict = { grounded: false, unsupported_claims: [] as string[] };
    if (answer.status === "answered" && answer.answer_md.trim()) {
      verdict = await verifyGrounded(compose(answer), passages, studentData, studentId);
      if (!verdict.grounded) {
        answer = await askModel(verdict.unsupported_claims.map((c) => `- ${c}`).join("\n") || "- (unspecified)");
        verdict = answer.status === "answered" && answer.answer_md.trim()
          ? await verifyGrounded(compose(answer), passages, studentData, studentId)
          : { grounded: false, unsupported_claims: [] };
      }
    }

    if (answer.status !== "answered" || !answer.answer_md.trim() || !verdict.grounded) {
      return reply(NOT_IN_MATERIAL, {
        ...base,
        category: cls.category,
        mode: "refusal",
        grounded: false,
        chunkIds,
        unanswered: true,
        unansweredReason: answer.status === "insufficient" ? "passages insufficient" : "answer failed the groundedness check",
      });
    }

    return reply(compose(answer), {
      ...base,
      category: cls.category,
      mode: answer.mode,
      grounded: true,
      chunkIds,
      unanswered: false,
      diagramIds: cleanDiagramIds(answer.diagram_ids).slice(0, 1),
    });
  } catch (e) {
    if (e instanceof LLMError) {
      await logEvent(studentId, "tutor_error", { kind: e.kind });
      throw new TutorUnavailable(
        e.kind === "config" ? "The tutor is not set up yet. Please tell your teacher." : "The tutor could not answer just now. Please try again in a moment.",
      );
    }
    throw e;
  }
}
