import JSZip from "jszip";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { admin } from "@/lib/supabase/admin";
import { selectAll } from "@/lib/supabase/paginate";
import { loadStudents, loadPrePost, loadOverview, loadResultStats, loadSurveySummary, loadTutorAnalytics, type StudentInfo } from "@/lib/analytics";
import { flatten, PARAM_KEYS, type ResultValues } from "@/lib/results/types";

/**
 * Research exports. Every file identifies people ONLY by anonymous research ID (P01, P02 ...):
 * names and roll numbers never appear. Student-typed text (tutor questions) is included as written.
 */

type Cell = string | number | boolean | null | undefined;

/** Escapes a CSV cell and neutralises spreadsheet formulas (cells starting with = + - @). */
export function csvCell(v: Cell): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows: Record<string, Cell>[], columns?: string[]): string {
  const cols = columns ?? [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return [cols.map(csvCell).join(","), ...rows.map((r) => cols.map((c) => csvCell(r[c])).join(","))].join("\n") + "\n";
}

export const EXPORT_KINDS = ["participants", "prepost", "quiz_items", "submissions", "tutor_log", "unanswered", "surveys", "engagement", "events"] as const;
export type ExportKind = (typeof EXPORT_KINDS)[number];

async function rid(): Promise<{ students: StudentInfo[]; byId: Map<string, string> }> {
  const students = await loadStudents();
  return { students, byId: new Map(students.map((s) => [s.id, s.research_id])) };
}

export async function buildCsv(kind: ExportKind): Promise<string> {
  const db = admin();
  const { students, byId } = await rid();

  if (kind === "participants") {
    return toCsv(
      students.map((s) => ({
        research_id: s.research_id,
        batch: s.batch,
        year: s.profile_data.year as string,
        welding_experience: s.profile_data.welding_experience as string,
        ar_vr_experience: s.profile_data.ar_vr_experience as string,
        gaming_hours: s.profile_data.gaming_hours as string,
        consented: s.consented,
        pretest_form: s.pretest_form,
        enrolled_at: s.created_at,
      })),
    );
  }

  if (kind === "prepost") {
    const { rows } = await loadPrePost(students);
    return toCsv(rows.map((r) => ({ research_id: r.research_id, pre_score: r.pre, post_score: r.post, retention_score: r.retention, n_gain: r.nGain, pre_form: r.pre_form, post_form: r.post_form, pre_finished_at: r.pre_at, post_finished_at: r.post_at })));
  }

  if (kind === "quiz_items") {
    const { data } = await selectAll(() =>
      db
        .from("quiz_attempt_items")
        .select("attempt_id, student_id, question_id, selected_ids, correct, confidence, reason_correct, reason_confidence, tier_class, time_ms, answered_at, quiz_attempts(kind, unit_id, form), quiz_questions(topic_tag, bloom_level, difficulty, is_four_tier, pool, stem)")
        .order("answered_at"),
    );
    type R = { attempt_id: string; student_id: string; question_id: string; selected_ids: string[]; correct: boolean; confidence: number | null; reason_correct: boolean | null; reason_confidence: number | null; tier_class: string | null; time_ms: number | null; answered_at: string; quiz_attempts: { kind: string; unit_id: string | null; form: string | null }; quiz_questions: { topic_tag: string | null; bloom_level: string | null; difficulty: string | null; is_four_tier: boolean; pool: string; stem: string } };
    return toCsv(
      ((data ?? []) as unknown as R[]).map((r) => ({
        research_id: byId.get(r.student_id),
        attempt_id: r.attempt_id,
        attempt_kind: r.quiz_attempts?.kind,
        test_form: r.quiz_attempts?.form,
        question_id: r.question_id,
        pool: r.quiz_questions?.pool,
        topic: r.quiz_questions?.topic_tag,
        bloom_level: r.quiz_questions?.bloom_level,
        difficulty: r.quiz_questions?.difficulty,
        four_tier: r.quiz_questions?.is_four_tier,
        selected: (r.selected_ids ?? []).join("|"),
        correct: r.correct,
        confidence: r.confidence,
        reason_correct: r.reason_correct,
        reason_confidence: r.reason_confidence,
        tier_class: r.tier_class,
        time_ms: r.time_ms,
        answered_at: r.answered_at,
      })),
    );
  }

  if (kind === "submissions") {
    const [{ data: subs }, { data: res }] = await Promise.all([
      selectAll(() => db.from("exercise_submissions").select("id, student_id, attempt_number, status, created_at, reject_reason, exercises(title)").order("created_at")),
      selectAll(() => db.from("extracted_results").select("submission_id, final_values, raw_extraction, corrected_fields, source, student_confirmed, confirmed_at, confidence")),
    ]);
    const bySub = new Map((res ?? []).map((r) => [r.submission_id as string, r]));
    const rows = (subs ?? []).map((s) => {
      const r = bySub.get(s.id as string);
      const fv = r?.final_values as ResultValues | undefined;
      const flat = fv ? flatten(fv) : {};
      const raw = r?.raw_extraction ? flatten(r.raw_extraction as ResultValues) : null;
      const conf = (r?.confidence as Record<string, number>) ?? {};
      const confValues = Object.values(conf);
      return {
        research_id: byId.get(s.student_id as string),
        submission_id: s.id,
        exercise: (s as unknown as { exercises: { title: string } | null }).exercises?.title,
        attempt_number: s.attempt_number,
        status: s.status,
        created_at: s.created_at,
        source: r?.source,
        student_confirmed: r?.student_confirmed ?? false,
        confirmed_at: r?.confirmed_at,
        corrected_field_count: ((r?.corrected_fields as string[]) ?? []).length,
        corrected_fields: ((r?.corrected_fields as string[]) ?? []).join("|"),
        mean_confidence: confValues.length ? Math.round((confValues.reduce((a, b) => a + b, 0) / confValues.length) * 1000) / 1000 : "",
        raw_total_score: raw?.total_score,
        ...flat,
      } as Record<string, Cell>;
    });
    const fixed = ["research_id", "submission_id", "exercise", "attempt_number", "status", "created_at", "source", "student_confirmed", "confirmed_at", "corrected_field_count", "corrected_fields", "mean_confidence", "raw_total_score", "total_score", "technique_score", "settings_pass", "defects_pass", "bend_pass", "amperage_value", "amperage_score"];
    const params = PARAM_KEYS.flatMap((k) => [`${k}_score`, `${k}_avg`, `${k}_min`, `${k}_max`, `${k}_failed`]);
    const defects = ["porosity", "spatter", "inclusion"].flatMap((d) => [`${d}_flagged`, `${d}_score`]);
    return toCsv(rows, [...fixed, ...params, ...defects]);
  }

  if (kind === "tutor_log" || kind === "unanswered") {
    if (kind === "unanswered") {
      const t = await loadTutorAnalytics(students);
      return toCsv(t.unanswered.map((u) => ({ research_id: u.research_id, asked_at: u.at, question: u.question, reason: u.reason, resolved: u.resolved })));
    }
    const { data: msgs } = await selectAll(() => db.from("tutor_messages").select("id, conversation_id, student_id, role, text, created_at").order("created_at"));
    const { data: metas } = await selectAll(() => db.from("tutor_message_meta").select("*"));
    const metaBy = new Map((metas ?? []).map((m) => [m.message_id as string, m]));
    // Source documents (teacher-only audit information) for every tutor answer.
    const [{ data: docRows }, { data: chunkRows }] = await Promise.all([
      db.from("documents").select("id, title"),
      selectAll(() => db.from("chunks").select("id, document_id")),
    ]);
    const docTitle = new Map((docRows ?? []).map((d) => [d.id as string, d.title as string]));
    const chunkDoc = new Map((chunkRows ?? []).map((c) => [c.id as string, docTitle.get(c.document_id as string) ?? ""]));
    const sourcesFor = (ids: string[]) => [...new Set(ids.map((i) => chunkDoc.get(i)).filter(Boolean))].join("; ");
    return toCsv(
      (msgs ?? []).map((m) => {
        const meta = metaBy.get(m.id as string);
        const research = byId.get(m.student_id as string);
        return {
          research_id: research,
          conversation_id: m.conversation_id,
          message_id: m.id,
          role: m.role,
          created_at: m.created_at,
          text: m.text,
          bloom_level: meta?.bloom_level,
          category: meta?.category,
          mode: meta?.mode,
          grounded: meta?.grounded_flag,
          flagged_unanswered: meta?.flagged_unanswered,
          response_ms: meta?.response_ms,
          student_followed_up: meta?.followed_up,
          retrieved_chunk_count: ((meta?.retrieved_chunk_ids as string[]) ?? []).length,
          source_documents: m.role === "tutor" ? sourcesFor((meta?.retrieved_chunk_ids as string[]) ?? []) : "",
        };
      }),
    );
  }

  if (kind === "surveys") {
    const { rows } = await loadSurveySummary(students);
    const cols = new Set<string>(["research_id", "survey", "completed_at"]);
    const flat = rows.map((r) => {
      const o: Record<string, Cell> = { research_id: r.research_id, survey: r.key, completed_at: r.at };
      for (const [k, v] of Object.entries(r.scores)) (o[`score_${k}`] = v), cols.add(`score_${k}`);
      for (const [k, v] of Object.entries(r.responses)) (o[`item_${k}`] = v), cols.add(`item_${k}`);
      return o;
    });
    return toCsv(flat, [...cols]);
  }

  if (kind === "engagement") {
    const [overview, { data: events }] = await Promise.all([loadOverview(students), selectAll(() => db.from("events").select("student_id, type, data, created_at").not("student_id", "is", null).order("created_at"))]);
    const agg = new Map<string, { logins: number; views: number; days: Set<string>; theory: number; quizzes: number; uploads: number; tutor: number }>();
    for (const e of events ?? []) {
      const a = agg.get(e.student_id as string) ?? { logins: 0, views: 0, days: new Set<string>(), theory: 0, quizzes: 0, uploads: 0, tutor: 0 };
      a.days.add((e.created_at as string).slice(0, 10));
      if (e.type === "login") a.logins++;
      if (e.type === "page_view") a.views++;
      if (e.type === "theory_time") a.theory += Number((e.data as { seconds?: number })?.seconds ?? 0);
      if (e.type === "quiz_finish" || e.type === "test_finish") a.quizzes++;
      if (e.type === "submission_upload") a.uploads++;
      if (e.type === "tutor_question") a.tutor++;
      agg.set(e.student_id as string, a);
    }
    const { data: badges } = await db.from("badges").select("student_id");
    const badgeCount = new Map<string, number>();
    for (const b of badges ?? []) badgeCount.set(b.student_id as string, (badgeCount.get(b.student_id as string) ?? 0) + 1);
    return toCsv(
      overview.rows.map((r) => {
        const a = agg.get(r.id);
        return {
          research_id: r.research_id,
          logins: a?.logins ?? 0,
          active_days: a?.days.size ?? 0,
          page_views: a?.views ?? 0,
          theory_seconds: a?.theory ?? 0,
          quizzes_and_tests_finished: a?.quizzes ?? 0,
          result_uploads: a?.uploads ?? 0,
          tutor_questions: a?.tutor ?? 0,
          units_mastered: r.unitsMastered,
          completion_percent: r.completionPercent,
          average_quiz_score: r.avgQuizScore,
          points: r.points,
          badges: badgeCount.get(r.id) ?? 0,
          last_active: r.lastActive,
        };
      }),
    );
  }

  // events
  const { data } = await selectAll(() => db.from("events").select("id, student_id, type, data, created_at").order("id"));
  return toCsv((data ?? []).map((e) => ({ event_id: e.id, research_id: e.student_id ? byId.get(e.student_id as string) : "", type: e.type, data: JSON.stringify(e.data), created_at: e.created_at })));
}

/** One-page summary of the pilot as a PDF. */
export async function buildSummaryPdf(): Promise<Uint8Array> {
  const students = await loadStudents();
  const [prepost, overview, results, surveys, tutor] = await Promise.all([loadPrePost(students), loadOverview(students), loadResultStats(), loadSurveySummary(students), loadTutorAnalytics(students)]);

  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  let page = pdf.addPage([595, 842]);
  let y = 800;
  const line = (text: string, opts: { b?: boolean; size?: number; gap?: number } = {}) => {
    const size = opts.size ?? 11;
    if (y < 60) {
      page = pdf.addPage([595, 842]);
      y = 800;
    }
    page.drawText(text.slice(0, 110), { x: 50, y, size, font: opts.b ? bold : font, color: rgb(0.1, 0.1, 0.1) });
    y -= size + (opts.gap ?? 5);
  };
  const f = (n: number | null | undefined, d = 1) => (n == null ? "n/a" : String(Math.round(n * 10 ** d) / 10 ** d));

  line("GMAW learning module: pilot summary", { b: true, size: 18, gap: 10 });
  line(`Generated ${new Date().toLocaleString("en-IN")}. Participants are identified by anonymous research ID only.`, { size: 9, gap: 12 });

  line("Participants", { b: true, size: 13 });
  line(`Enrolled: ${students.length}   Consented: ${students.filter((s) => s.consented).length}   Active in last 7 days: ${overview.averages.activeLast7Days}`);
  line(`Average course completion: ${overview.averages.avgCompletion} percent   Average quiz score: ${f(overview.averages.avgQuiz)}`, { gap: 12 });

  line("Pre-test and post-test", { b: true, size: 13 });
  const n = prepost.rows.filter((r) => r.pre != null && r.post != null).length;
  line(`Students with both tests: ${n}`);
  line(`Class mean pre: ${f(prepost.classPre)}   post: ${f(prepost.classPost)}   class normalised gain: ${f(prepost.classGain, 2)}   mean of individual gains: ${f(prepost.meanStudentGain, 2)}`);
  for (const r of prepost.rows) line(`  ${r.research_id}: pre ${f(r.pre)}  post ${f(r.post)}  retention ${f(r.retention)}  N-gain ${f(r.nGain, 2)}`, { size: 9, gap: 3 });
  y -= 8;

  line("Simulator results", { b: true, size: 13 });
  line(`Confirmed results: ${results.count}   Extraction read by vision: ${results.extraction.visionRows}   with student corrections: ${results.extraction.withCorrections}`);
  line(`Defects flagged - porosity: ${results.defects.porosity}, spatter: ${results.defects.spatter}, inclusion: ${results.defects.inclusion}`);
  for (const p of results.params) line(`  ${p.label}: mean score ${f(p.average)}, lowest parameter in ${p.lowestCount} results`, { size: 9, gap: 3 });
  y -= 8;

  line("AI tutor", { b: true, size: 13 });
  line(`Questions: ${tutor.totalQuestions}   Answers from the knowledge base: ${tutor.ragAnswers}   flagged ungrounded: ${tutor.ungroundedShare} percent   unanswered questions logged: ${tutor.unanswered.length}`, { gap: 12 });

  line("Surveys", { b: true, size: 13 });
  if (Object.keys(surveys.summary).length === 0) line("No survey responses yet.");
  for (const [k, s] of Object.entries(surveys.summary)) line(`${k} (n=${s.n}): ${Object.entries(s.means).map(([a, b]) => `${a} ${b}`).join(", ")}`, { size: 10 });

  return pdf.save();
}

export async function buildZip(): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const kind of EXPORT_KINDS) zip.file(`${kind}.csv`, await buildCsv(kind));
  zip.file("summary.pdf", await buildSummaryPdf());
  zip.file("README.txt", "Research export. All people are identified by anonymous research IDs (P01, P02 ...). Names and roll numbers are not included.\n");
  return zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
}
