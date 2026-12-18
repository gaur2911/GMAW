import { admin } from "@/lib/supabase/admin";
import { selectAll } from "@/lib/supabase/paginate";
import { getSettings } from "@/lib/settings";
import { getCourse, getTestStates, getUnit, updateProgress } from "@/lib/progress";
import { awardDailyPractice, awardPoints, evaluateBadges } from "@/lib/gamification";
import { POINTS } from "@/lib/gamification/config";
import { logEvent } from "@/lib/events";
import { classifyFourTier, isCorrectChoice, itemScore, percent, pickWeighted, shuffle } from "@/lib/quiz/engine";
import type { StudentRow } from "@/lib/auth";

/** Quiz and test flow on the server: start an attempt, mark answers, finish and reward. */

export type AttemptKind = "unit" | "practice" | "weakness" | "pre" | "post" | "retention";
export const TEST_KINDS: AttemptKind[] = ["pre", "post", "retention"];

interface QuestionRow {
  id: string;
  type: "single" | "multiple";
  stem: string;
  options: { id: string; text: string }[];
  correct_ids: string[];
  explanation: string;
  topic_tag: string | null;
  misconception_tag: string | null;
  misconception_note: string | null;
  is_four_tier: boolean;
  reason_options: { id: string; text: string }[] | null;
  correct_reason_id: string | null;
  unit_id: string | null;
  pool: string;
}

/** What the browser may see: never the answer key, explanation or misconception note. */
export interface PublicQuestion {
  id: string;
  type: "single" | "multiple";
  stem: string;
  options: { id: string; text: string }[];
  isFourTier: boolean;
  reasonOptions: { id: string; text: string }[] | null;
}

function publicQuestion(q: QuestionRow): PublicQuestion {
  return {
    id: q.id,
    type: q.type,
    stem: q.stem,
    options: shuffle(q.options),
    isFourTier: q.is_four_tier,
    reasonOptions: q.reason_options ? shuffle(q.reason_options) : null,
  };
}

/** Per-topic accuracy of one student over all their unit-quiz answers. */
async function accuracyByTopic(studentId: string): Promise<Map<string, number>> {
  const { data } = await selectAll(() => admin().from("quiz_attempt_items").select("correct, quiz_questions!inner(topic_tag)").eq("student_id", studentId));
  const agg = new Map<string, { c: number; n: number }>();
  for (const r of (data ?? []) as unknown as { correct: boolean; quiz_questions: { topic_tag: string | null } }[]) {
    const tag = r.quiz_questions?.topic_tag;
    if (!tag) continue;
    const a = agg.get(tag) ?? { c: 0, n: 0 };
    a.n++;
    if (r.correct) a.c++;
    agg.set(tag, a);
  }
  return new Map([...agg].map(([k, v]) => [k, v.c / v.n]));
}

export type StartResult =
  | { ok: true; attemptId: string; questions: PublicQuestion[]; kind: AttemptKind; feedbackMode: boolean }
  | { ok: false; status: number; error: string };

export async function startAttempt(
  student: StudentRow,
  input: { kind: AttemptKind; unitId?: string | null; topic?: string | null },
): Promise<StartResult> {
  const db = admin();
  const course = await getCourse(student.id);
  if (!course) return { ok: false, status: 409, error: "The course is not ready yet." };
  const { kind } = input;
  let questions: QuestionRow[] = [];
  let form: "A" | "B" | null = null;
  let unitId: string | null = null;

  if (kind === "unit") {
    if (!input.unitId) return { ok: false, status: 400, error: "A unit is required." };
    const unit = await getUnit(input.unitId);
    const view = course.allUnits.find((u) => u.id === input.unitId);
    if (!unit || !view) return { ok: false, status: 404, error: "Unit not found." };
    if (view.status === "locked") return { ok: false, status: 403, error: "This unit is locked. Finish the previous unit quiz first." };
    unitId = unit.id;
    const { data } = await db.from("quiz_questions").select("*").eq("unit_id", unit.id).eq("pool", "unit").eq("grounded", true);
    questions = (data ?? []) as QuestionRow[];
  } else if (kind === "practice" || kind === "weakness") {
    const open = new Set(course.allUnits.filter((u) => u.status !== "locked").map((u) => u.id));
    if (open.size === 0) return { ok: false, status: 403, error: "Practice opens after the pre-test." };
    const { data } = await db.from("quiz_questions").select("*").eq("course_version_id", course.versionId).eq("pool", "unit").eq("grounded", true);
    let pool = ((data ?? []) as QuestionRow[]).filter((q) => q.unit_id && open.has(q.unit_id));
    if (kind === "weakness" && input.topic) {
      const same = pool.filter((q) => q.topic_tag === input.topic);
      if (same.length >= 3) pool = same;
    }
    const acc = await accuracyByTopic(student.id);
    questions = pickWeighted(pool, acc, kind === "weakness" ? 6 : 10);
    if (input.unitId) unitId = input.unitId;
  } else {
    // pre, post or retention test
    const states = await getTestStates(student.id, course);
    const state = states[kind];
    if (!state.unlocked) return { ok: false, status: 403, error: state.lockedReason ?? "This test is not open yet." };
    if (kind !== "retention" && state.done) return { ok: false, status: 409, error: "You have already completed this test." };
    const other = student.pretest_form === "A" ? "B" : "A";
    form = kind === "post" ? other : student.pretest_form;
    const { data } = await db
      .from("quiz_questions")
      .select("*")
      .eq("course_version_id", course.versionId)
      .in("pool", ["testbank", "misconception"])
      .eq("form", form)
      .eq("grounded", true);
    questions = (data ?? []) as QuestionRow[];
    if (questions.length < 6) return { ok: false, status: 409, error: "The test is not ready yet. Please ask your teacher." };
    // Resume an unfinished attempt of the same test instead of creating a second one.
    const { data: open } = await db
      .from("quiz_attempts")
      .select("id, question_ids")
      .eq("student_id", student.id)
      .eq("kind", kind)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (open) {
      const byId = new Map(questions.map((q) => [q.id, q]));
      const ordered = (open.question_ids as string[]).map((id) => byId.get(id)).filter((q): q is QuestionRow => !!q);
      return { ok: true, attemptId: open.id as string, questions: ordered.map(publicQuestion), kind, feedbackMode: false };
    }
  }

  if (questions.length === 0) return { ok: false, status: 409, error: "There are no questions here yet." };
  questions = shuffle(questions);

  const { data: attempt, error } = await db
    .from("quiz_attempts")
    .insert({
      student_id: student.id,
      kind,
      unit_id: unitId,
      form,
      question_ids: questions.map((q) => q.id),
      total_count: questions.length,
      meta: input.topic ? { topic: input.topic } : {},
    })
    .select("id")
    .single();
  if (error) return { ok: false, status: 500, error: error.message };
  await logEvent(student.id, "quiz_start", { attempt_id: attempt.id, kind, unit_id: unitId });
  return { ok: true, attemptId: attempt.id as string, questions: questions.map(publicQuestion), kind, feedbackMode: !TEST_KINDS.includes(kind) };
}

export interface AnswerInput {
  attemptId: string;
  questionId: string;
  selected: string[];
  confidence?: number | null;
  reasonId?: string | null;
  reasonConfidence?: number | null;
  timeMs?: number | null;
}

export type AnswerResult =
  | { ok: true; correct: boolean; correctIds?: string[]; explanation?: string }
  | { ok: false; status: number; error: string };

export async function recordAnswer(studentId: string, a: AnswerInput): Promise<AnswerResult> {
  const db = admin();
  const { data: attempt } = await db.from("quiz_attempts").select("*").eq("id", a.attemptId).eq("student_id", studentId).maybeSingle();
  if (!attempt) return { ok: false, status: 404, error: "Attempt not found." };
  if (attempt.status !== "in_progress") return { ok: false, status: 409, error: "This attempt is finished." };
  if (!(attempt.question_ids as string[]).includes(a.questionId)) return { ok: false, status: 400, error: "Question is not part of this attempt." };

  const { data: q } = await db.from("quiz_questions").select("*").eq("id", a.questionId).maybeSingle();
  if (!q) return { ok: false, status: 404, error: "Question not found." };
  const question = q as QuestionRow;

  const validIds = new Set(question.options.map((o) => o.id));
  const selected = [...new Set(a.selected.filter((id) => validIds.has(id)))];
  const answerCorrect = isCorrectChoice(selected, question.correct_ids);
  const reasonCorrect = question.is_four_tier ? a.reasonId === question.correct_reason_id : null;
  const tier = question.is_four_tier
    ? classifyFourTier({ answerCorrect, confidence: a.confidence ?? null, reasonCorrect: reasonCorrect === true, reasonConfidence: a.reasonConfidence ?? null })
    : null;
  const counts = itemScore(question.is_four_tier, answerCorrect, reasonCorrect);

  const { error } = await db.from("quiz_attempt_items").upsert(
    {
      attempt_id: a.attemptId,
      student_id: studentId,
      question_id: a.questionId,
      selected_ids: selected,
      correct: counts,
      confidence: a.confidence ?? null,
      reason_id: a.reasonId ?? null,
      reason_correct: reasonCorrect,
      reason_confidence: a.reasonConfidence ?? null,
      tier_class: tier,
      time_ms: a.timeMs ?? null,
      answered_at: new Date().toISOString(),
    },
    { onConflict: "attempt_id,question_id" },
  );
  if (error) return { ok: false, status: 500, error: error.message };
  await logEvent(studentId, "quiz_item", { attempt_id: a.attemptId, question_id: a.questionId, correct: counts, confidence: a.confidence ?? null, time_ms: a.timeMs ?? null });

  const feedback = !TEST_KINDS.includes(attempt.kind as AttemptKind);
  return feedback ? { ok: true, correct: counts, correctIds: question.correct_ids, explanation: question.explanation } : { ok: true, correct: false };
}

export interface FinishResult {
  scorePercent: number;
  correctCount: number;
  total: number;
  kind: AttemptKind;
  mastered?: boolean;
  masteryThreshold?: number;
  newBadges: string[];
  nGain?: number | null;
}

export async function finishAttempt(student: StudentRow, attemptId: string): Promise<FinishResult | { error: string; status: number }> {
  const db = admin();
  const { data: attempt } = await db.from("quiz_attempts").select("*").eq("id", attemptId).eq("student_id", student.id).maybeSingle();
  if (!attempt) return { error: "Attempt not found.", status: 404 };

  const { data: items } = await db.from("quiz_attempt_items").select("question_id, correct").eq("attempt_id", attemptId);
  const total = (attempt.question_ids as string[]).length;
  const correctCount = (items ?? []).filter((i) => i.correct).length;
  const score = percent(correctCount, total);
  const kind = attempt.kind as AttemptKind;
  const settings = await getSettings();

  if (attempt.status !== "finished") {
    await db.from("quiz_attempts").update({ status: "finished", score_percent: score, correct_count: correctCount, total_count: total, finished_at: new Date().toISOString() }).eq("id", attemptId);
  } else {
    return { scorePercent: Number(attempt.score_percent), correctCount: attempt.correct_count as number, total, kind, newBadges: [] };
  }

  const result: FinishResult = { scorePercent: score, correctCount, total, kind, newBadges: [] };

  if (kind === "unit" && attempt.unit_id) {
    const unit = await getUnit(attempt.unit_id as string);
    if (unit) {
      const mastered = score >= settings.mastery_threshold;
      const prev = await db.from("student_progress").select("quiz_mastered").eq("student_id", student.id).eq("unit_id", unit.id).maybeSingle();
      await updateProgress(student.id, unit, { best_quiz_score: score, quiz_mastered: mastered ? true : (prev.data?.quiz_mastered ?? false) });
      result.mastered = mastered;
      result.masteryThreshold = settings.mastery_threshold;
      await awardPoints(student.id, "quiz_completed", POINTS.quizCompleted, { dedupeKey: `quiz:${attemptId}` });
      if (mastered) await awardPoints(student.id, "quiz_mastery", POINTS.quizMastery, { dedupeKey: `mastery:${unit.slug}` });
      if (score >= 100) await awardPoints(student.id, "quiz_perfect", POINTS.quizPerfect, { dedupeKey: `perfect:${unit.slug}` });
    }
  } else if (kind === "practice" || kind === "weakness") {
    await awardPoints(student.id, "quiz_completed", POINTS.quizCompleted, { dedupeKey: `quiz:${attemptId}` });
  } else {
    await awardPoints(student.id, `test_${kind}`, POINTS.testCompleted, { dedupeKey: `test:${kind}:${attemptId}` });
    if (kind === "post") {
      const { data: pre } = await db.from("quiz_attempts").select("score_percent").eq("student_id", student.id).eq("kind", "pre").eq("status", "finished").order("finished_at", { ascending: false }).limit(1).maybeSingle();
      if (pre) {
        const { normalizedGain } = await import("@/lib/quiz/engine");
        result.nGain = normalizedGain(Number(pre.score_percent), score);
      }
    }
  }

  await awardDailyPractice(student.id);
  await logEvent(student.id, kind === "pre" || kind === "post" || kind === "retention" ? "test_finish" : "quiz_finish", { attempt_id: attemptId, kind, score, unit_id: attempt.unit_id ?? null });
  result.newBadges = await evaluateBadges(student.id);
  return result;
}
