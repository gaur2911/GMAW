import { admin } from "@/lib/supabase/admin";

/**
 * Research event log (one row per thing a student does).
 * Never throws: logging must not break the app.
 *
 * Event types used: login, page_view, unit_start, theory_time, quiz_start, quiz_item,
 * quiz_finish, test_finish, checklist_done, submission_upload, extraction_review,
 * extraction_correction, tutor_question, tutor_answer, badge_award, points_award,
 * survey_complete, consent, password_change, data_deletion.
 */
export async function logEvent(studentId: string | null, type: string, data: Record<string, unknown> = {}) {
  try {
    await admin().from("events").insert({ student_id: studentId, type, data });
  } catch {
    /* ignore */
  }
}
