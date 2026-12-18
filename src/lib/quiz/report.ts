import { admin } from "@/lib/supabase/admin";

export interface MisconceptionReport {
  misconceptions: { topic: string; note: string; explanation: string }[];
  review: { stem: string; correct: boolean; explanation: string }[];
}

/**
 * Builds the misconception report for one finished test attempt.
 * A "misconception" is a four-tier item where the student was sure of both tiers and still wrong.
 */
export async function buildMisconceptionReport(attemptId: string): Promise<MisconceptionReport> {
  const { data } = await admin()
    .from("quiz_attempt_items")
    .select("correct, tier_class, quiz_questions!inner(stem, explanation, topic_tag, misconception_note, is_four_tier)")
    .eq("attempt_id", attemptId);
  const rows = (data ?? []) as unknown as {
    correct: boolean;
    tier_class: string | null;
    quiz_questions: { stem: string; explanation: string; topic_tag: string | null; misconception_note: string | null; is_four_tier: boolean };
  }[];

  return {
    misconceptions: rows
      .filter((r) => r.quiz_questions.is_four_tier && r.tier_class === "misconception")
      .map((r) => ({ topic: r.quiz_questions.topic_tag ?? "welding", note: r.quiz_questions.misconception_note ?? "", explanation: r.quiz_questions.explanation })),
    review: rows.map((r) => ({ stem: r.quiz_questions.stem, correct: r.correct, explanation: r.quiz_questions.explanation })),
  };
}
