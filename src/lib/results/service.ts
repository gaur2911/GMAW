import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { getCourse, getUnit, updateProgress } from "@/lib/progress";
import { awardDailyPractice, awardPoints, evaluateBadges } from "@/lib/gamification";
import { POINTS } from "@/lib/gamification/config";
import { logEvent } from "@/lib/events";
import { LLMError, type LlmImage } from "@/lib/llm";
import { extractResults } from "@/lib/results/extract";
import { generateFeedback, type Feedback } from "@/lib/results/feedback";
import { clampScores, correctedFields, emptyValues, fieldsNeedingReview, flatten, normalizeValues, type ResultValues } from "@/lib/results/types";
import { withinTokenBudget } from "@/lib/ratelimit";
import type { StudentRow } from "@/lib/auth";

/** Everything about result submissions on the server. Submissions are never overwritten or deleted by students. */

const MAX_IMAGES = 6;
const MAX_IMAGE_BYTES = 15 * 1024 * 1024;

export type ServiceError = { ok: false; status: number; error: string };

function mediaTypeOf(bytes: Uint8Array): LlmImage["mediaType"] | null {
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) return "image/webp";
  return null;
}

export async function createSubmission(
  student: StudentRow,
  exerciseId: string,
  imageCount: number,
): Promise<{ ok: true; submissionId: string; attemptNumber: number; uploads: { path: string; token: string }[] } | ServiceError> {
  const db = admin();
  if (imageCount < 0 || imageCount > MAX_IMAGES) return { ok: false, status: 400, error: `Please add between 1 and ${MAX_IMAGES} images, or use manual entry.` };

  const { data: ex } = await db.from("exercises").select("id, unit_id").eq("id", exerciseId).maybeSingle();
  if (!ex) return { ok: false, status: 404, error: "Exercise not found." };
  const unit = await getUnit(ex.unit_id as string);
  const course = await getCourse(student.id);
  const view = course?.allUnits.find((u) => u.id === ex.unit_id);
  if (!unit || !view || view.status === "locked") return { ok: false, status: 403, error: "This exercise is not open yet." };

  // Attempt numbers only ever go up, so history is never overwritten.
  for (let tries = 0; tries < 3; tries++) {
    const { data: last } = await db.from("exercise_submissions").select("attempt_number").eq("student_id", student.id).eq("exercise_id", exerciseId).order("attempt_number", { ascending: false }).limit(1).maybeSingle();
    const attempt = ((last?.attempt_number as number) ?? 0) + 1;
    const { data: sub, error } = await db
      .from("exercise_submissions")
      .insert({ student_id: student.id, exercise_id: exerciseId, unit_id: ex.unit_id, attempt_number: attempt, status: imageCount === 0 ? "needs_review" : "processing" })
      .select("id")
      .single();
    if (error) {
      if (tries === 2) return { ok: false, status: 500, error: error.message };
      continue;
    }
    const submissionId = sub.id as string;
    const uploads: { path: string; token: string }[] = [];
    for (let i = 0; i < imageCount; i++) {
      const path = `${student.id}/${submissionId}/${i + 1}.jpg`;
      const { data, error: sErr } = await db.storage.from("submissions").createSignedUploadUrl(path);
      if (sErr || !data) return { ok: false, status: 500, error: sErr?.message ?? "Could not prepare the upload." };
      uploads.push({ path, token: data.token });
      await db.from("submission_images").insert({ submission_id: submissionId, student_id: student.id, storage_path: path, position: i });
    }
    if (imageCount === 0) {
      await db.from("extracted_results").insert({ submission_id: submissionId, student_id: student.id, source: "manual", raw_extraction: null, final_values: emptyValues(), confidence: {} });
    }
    await logEvent(student.id, "submission_upload", { submission_id: submissionId, exercise_id: exerciseId, images: imageCount, attempt });
    return { ok: true, submissionId, attemptNumber: attempt, uploads };
  }
  return { ok: false, status: 500, error: "Could not create the submission." };
}

export type ProcessResult =
  | { ok: true; status: "needs_review"; reviewFields: string[]; readFailed?: boolean }
  | { ok: true; status: "rejected"; reason: string }
  | ServiceError;

export async function processSubmission(student: StudentRow, submissionId: string): Promise<ProcessResult> {
  const db = admin();
  const { data: sub } = await db.from("exercise_submissions").select("*").eq("id", submissionId).eq("student_id", student.id).maybeSingle();
  if (!sub) return { ok: false, status: 404, error: "Submission not found." };
  if (sub.status !== "processing") return { ok: false, status: 409, error: "This submission was already processed." };

  const { data: imgRows } = await db.from("submission_images").select("storage_path, position").eq("submission_id", submissionId).order("position");
  const images: LlmImage[] = [];
  for (const row of imgRows ?? []) {
    const { data: file } = await db.storage.from("submissions").download(row.storage_path as string);
    if (!file) return { ok: false, status: 400, error: "An image did not finish uploading. Please try again." };
    if (file.size > MAX_IMAGE_BYTES) return { ok: false, status: 400, error: "An image is larger than 15 MB." };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const mt = mediaTypeOf(bytes);
    if (!mt) return { ok: false, status: 400, error: "Only JPG, PNG or WEBP pictures can be read. HEIC pictures are converted in the browser before upload." };
    images.push({ mediaType: mt, data: Buffer.from(bytes).toString("base64") });
    await db.from("submission_images").update({ size_bytes: bytes.length }).eq("submission_id", submissionId).eq("position", row.position);
  }
  if (images.length === 0) return { ok: false, status: 400, error: "No images were uploaded." };
  if (!(await withinTokenBudget(student.id))) return { ok: false, status: 429, error: "You have reached today's limit for automatic reading. Please use manual entry, or try again tomorrow." };

  const settings = await getSettings();
  try {
    const ext = await extractResults(images, student.id);
    if (!ext.isAnalysisScreen) {
      const reason = ext.reason ?? "This does not look like the Analysis screen.";
      await db.from("exercise_submissions").update({ status: "rejected", reject_reason: reason }).eq("id", submissionId);
      return { ok: true, status: "rejected", reason };
    }
    const review = fieldsNeedingReview(ext.values, ext.confidence, settings.extraction_confidence_threshold);
    await db.from("extracted_results").upsert(
      { submission_id: submissionId, student_id: student.id, source: "vision", raw_extraction: ext.values, final_values: ext.values, confidence: ext.confidence, model: process.env.ANTHROPIC_MODEL ?? null },
      { onConflict: "submission_id" },
    );
    await db.from("exercise_submissions").update({ status: "needs_review" }).eq("id", submissionId);
    return { ok: true, status: "needs_review", reviewFields: review };
  } catch (e) {
    if (!(e instanceof LLMError)) throw e;
    // The model could not read it: fall back to manual entry so the student is never stuck.
    await db.from("extracted_results").upsert(
      { submission_id: submissionId, student_id: student.id, source: "manual", raw_extraction: null, final_values: emptyValues(), confidence: {} },
      { onConflict: "submission_id" },
    );
    await db.from("exercise_submissions").update({ status: "needs_review" }).eq("id", submissionId);
    await logEvent(student.id, "extraction_failed", { submission_id: submissionId, kind: e.kind });
    return { ok: true, status: "needs_review", reviewFields: [], readFailed: true };
  }
}

export type ConfirmResult = { ok: true; newBadges: string[]; improved: boolean; personalBest: boolean } | ServiceError;

export async function confirmSubmission(student: StudentRow, submissionId: string, input: ResultValues): Promise<ConfirmResult> {
  const db = admin();
  const { data: sub } = await db.from("exercise_submissions").select("*").eq("id", submissionId).eq("student_id", student.id).maybeSingle();
  if (!sub) return { ok: false, status: 404, error: "Submission not found." };
  if (sub.status === "confirmed" || sub.status === "manual") return { ok: false, status: 409, error: "This result is already saved." };
  if (sub.status === "rejected" || sub.status === "processing") return { ok: false, status: 409, error: "This submission cannot be confirmed." };

  const { data: res } = await db.from("extracted_results").select("*").eq("submission_id", submissionId).maybeSingle();
  if (!res) return { ok: false, status: 404, error: "Result not found." };

  const finalValues = clampScores(normalizeValues(input));
  if (finalValues.total_score == null) return { ok: false, status: 400, error: "Please enter the total score before saving." };

  const raw = res.raw_extraction ? normalizeValues(res.raw_extraction as ResultValues) : null;
  const corrected = raw ? correctedFields(raw, finalValues) : [];

  await db
    .from("extracted_results")
    .update({ final_values: finalValues, corrected_fields: corrected, student_confirmed: true, confirmed_at: new Date().toISOString() })
    .eq("submission_id", submissionId);
  await db.from("exercise_submissions").update({ status: res.source === "manual" ? "manual" : "confirmed" }).eq("id", submissionId);
  // "manual" results are confirmed data too; extracted_results.student_confirmed tells them apart from unconfirmed ones.
  await logEvent(student.id, "extraction_review", { submission_id: submissionId, source: res.source, corrected_count: corrected.length });
  if (corrected.length > 0) await logEvent(student.id, "extraction_correction", { submission_id: submissionId, fields: corrected });

  // Rewards: compare with this student's earlier confirmed attempts at the same exercise.
  const { data: earlier } = await db
    .from("exercise_submissions")
    .select("id, created_at")
    .eq("student_id", student.id)
    .eq("exercise_id", sub.exercise_id)
    .in("status", ["confirmed", "manual"])
    .neq("id", submissionId)
    .lt("created_at", sub.created_at)
    .order("created_at", { ascending: false });
  let previousTotals: number[] = [];
  if (earlier && earlier.length > 0) {
    const { data: prevRes } = await db.from("extracted_results").select("submission_id, final_values").in("submission_id", earlier.map((e) => e.id as string)).eq("student_confirmed", true);
    const byId = new Map((prevRes ?? []).map((r) => [r.submission_id as string, flatten(r.final_values as ResultValues).total_score]));
    previousTotals = earlier.map((e) => byId.get(e.id as string)).filter((n): n is number => typeof n === "number");
  }
  const total = finalValues.total_score;
  const improved = previousTotals.length > 0 && total > previousTotals[0];
  const personalBest = previousTotals.length > 0 && total > Math.max(...previousTotals);

  await awardPoints(student.id, "submission_confirmed", POINTS.submissionConfirmed, { dedupeKey: `sub:${submissionId}` });
  if (improved) await awardPoints(student.id, "improvement", POINTS.improvement, { dedupeKey: `improve:${submissionId}` });
  if (personalBest) await awardPoints(student.id, "personal_best", POINTS.personalBest, { dedupeKey: `pb:${submissionId}` });
  await awardDailyPractice(student.id);

  const unit = await getUnit(sub.unit_id as string);
  if (unit) await updateProgress(student.id, unit, { exercise_done: true });
  const newBadges = await evaluateBadges(student.id);
  return { ok: true, newBadges, improved, personalBest };
}

export async function ensureFeedback(student: StudentRow, submissionId: string): Promise<{ ok: true; feedback: Feedback } | ServiceError> {
  const db = admin();
  const { data: sub } = await db.from("exercise_submissions").select("*").eq("id", submissionId).eq("student_id", student.id).maybeSingle();
  if (!sub) return { ok: false, status: 404, error: "Submission not found." };
  if (sub.feedback) return { ok: true, feedback: sub.feedback as Feedback };
  if (!["confirmed", "manual"].includes(sub.status as string)) return { ok: false, status: 409, error: "Save your result first." };

  const { data: res } = await db.from("extracted_results").select("final_values").eq("submission_id", submissionId).eq("student_confirmed", true).maybeSingle();
  if (!res?.final_values) return { ok: false, status: 409, error: "Save your result first." };
  const values = res.final_values as ResultValues;

  const { data: earlier } = await db
    .from("exercise_submissions")
    .select("id")
    .eq("student_id", student.id)
    .eq("exercise_id", sub.exercise_id)
    .in("status", ["confirmed", "manual"])
    .lt("created_at", sub.created_at)
    .order("created_at", { ascending: false });
  let previous: ResultValues | null = null;
  const prevTotals: number[] = [];
  if (earlier && earlier.length > 0) {
    const { data: prevRes } = await db.from("extracted_results").select("submission_id, final_values").in("submission_id", earlier.map((e) => e.id as string)).eq("student_confirmed", true);
    const byId = new Map((prevRes ?? []).map((r) => [r.submission_id as string, r.final_values as ResultValues]));
    for (const e of earlier) {
      const v = byId.get(e.id as string);
      if (!v) continue;
      if (!previous) previous = v;
      if (v.total_score != null) prevTotals.push(v.total_score);
    }
  }

  const { data: exercise } = await db.from("exercises").select("title, targets").eq("id", sub.exercise_id).maybeSingle();
  const settings = await getSettings();
  const feedback = await generateFeedback({
    studentId: student.id,
    values,
    previous,
    exerciseTitle: (exercise?.title as string) ?? "the exercise",
    targets: (exercise?.targets as { parameter: string; target: string }[]) ?? [],
    passing: settings.exercise_passing_score,
    personalBest: values.total_score != null && prevTotals.length > 0 && values.total_score > Math.max(...prevTotals),
  });
  await db.from("exercise_submissions").update({ feedback, feedback_at: new Date().toISOString() }).eq("id", submissionId);
  return { ok: true, feedback };
}
