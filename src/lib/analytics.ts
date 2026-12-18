import { admin } from "@/lib/supabase/admin";
import { getCourse } from "@/lib/progress";
import { toPublicUrl } from "@/lib/supabase/urls";
import { selectAll } from "@/lib/supabase/paginate";
import { normalizedGain } from "@/lib/quiz/engine";
import { PARAM_KEYS, PARAM_LABELS, flatten, type ResultValues } from "@/lib/results/types";

/**
 * Read-only aggregation for the teacher dashboard and the research exports.
 * It loads data with the service role (the teacher is checked by the caller) and works in memory,
 * which is fine for a pilot with a few dozen students.
 */

export interface StudentInfo {
  id: string;
  research_id: string;
  full_name: string;
  roll_number: string;
  batch: string | null;
  pretest_form: string;
  profile_data: Record<string, string | boolean>;
  consented: boolean;
  created_at: string;
}

export async function loadStudents(): Promise<StudentInfo[]> {
  const { data } = await admin().from("students").select("*").order("research_id");
  return (data ?? []).map((s) => ({
    id: s.id as string,
    research_id: s.research_id as string,
    full_name: s.full_name as string,
    roll_number: s.roll_number as string,
    batch: (s.batch as string) ?? null,
    pretest_form: s.pretest_form as string,
    profile_data: (s.profile_data as Record<string, string | boolean>) ?? {},
    consented: !!s.consented_at,
    created_at: s.created_at as string,
  }));
}

// ----------------------------------------------------------------------------------------------
// Pre/post tests and N-gain
// ----------------------------------------------------------------------------------------------
export interface PrePostRow {
  research_id: string;
  pre: number | null;
  post: number | null;
  retention: number | null;
  nGain: number | null;
  pre_form: string;
  post_form: string;
  pre_at: string | null;
  post_at: string | null;
}

export async function loadPrePost(students: StudentInfo[]): Promise<{ rows: PrePostRow[]; classPre: number | null; classPost: number | null; classGain: number | null; meanStudentGain: number | null }> {
  const { data } = await admin().from("quiz_attempts").select("student_id, kind, score_percent, finished_at, form").in("kind", ["pre", "post", "retention"]).eq("status", "finished").order("finished_at", { ascending: true });
  const byStudent = new Map<string, Map<string, { score: number; at: string; form: string | null }>>();
  for (const a of data ?? []) {
    const m = byStudent.get(a.student_id as string) ?? new Map();
    m.set(a.kind as string, { score: Number(a.score_percent), at: a.finished_at as string, form: (a.form as string) ?? null }); // latest of each kind wins
    byStudent.set(a.student_id as string, m);
  }
  const rows: PrePostRow[] = students.map((s) => {
    const m = byStudent.get(s.id);
    const pre = m?.get("pre"), post = m?.get("post"), ret = m?.get("retention");
    return {
      research_id: s.research_id,
      pre: pre?.score ?? null,
      post: post?.score ?? null,
      retention: ret?.score ?? null,
      nGain: pre && post ? normalizedGain(pre.score, post.score) : null,
      pre_form: pre?.form ?? s.pretest_form,
      post_form: post?.form ?? (s.pretest_form === "A" ? "B" : "A"),
      pre_at: pre?.at ?? null,
      post_at: post?.at ?? null,
    };
  });
  const both = rows.filter((r) => r.pre != null && r.post != null);
  const mean = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 100) / 100 : null);
  const classPre = mean(both.map((r) => r.pre!));
  const classPost = mean(both.map((r) => r.post!));
  return {
    rows,
    classPre,
    classPost,
    classGain: classPre != null && classPost != null ? normalizedGain(classPre, classPost) : null,
    meanStudentGain: mean(rows.map((r) => r.nGain).filter((x): x is number => x != null)),
  };
}

// ----------------------------------------------------------------------------------------------
// Learning analytics
// ----------------------------------------------------------------------------------------------
export interface OverviewRow {
  id: string;
  research_id: string;
  full_name: string;
  unitsMastered: number;
  completionPercent: number;
  avgQuizScore: number | null;
  submissions: number;
  tutorQuestions: number;
  points: number;
  lastActive: string | null;
}

export async function loadOverview(students: StudentInfo[]) {
  const db = admin();
  const course = await getCourse(null);
  const units = course?.units ?? [];
  const slugs = new Set(units.map((u) => u.slug));
  const [prog, attempts, subs, tutor, points, events] = await Promise.all([
    selectAll(() => db.from("student_progress").select("student_id, unit_slug, quiz_mastered, exercise_done")),
    selectAll(() => db.from("quiz_attempts").select("student_id, score_percent, kind").eq("status", "finished").in("kind", ["unit", "practice", "weakness"])),
    selectAll(() => db.from("exercise_submissions").select("student_id, status").in("status", ["confirmed", "manual"])),
    selectAll(() => db.from("tutor_messages").select("student_id").eq("role", "student")),
    selectAll(() => db.from("points_events").select("student_id, points")),
    selectAll(() => db.from("events").select("student_id, created_at").not("student_id", "is", null).order("created_at", { ascending: false }), 50_000),
  ]);

  const mastered = new Map<string, Set<string>>();
  for (const p of prog.data ?? []) {
    if (p.quiz_mastered && slugs.has(p.unit_slug as string)) {
      const set = mastered.get(p.student_id as string) ?? new Set();
      set.add(p.unit_slug as string);
      mastered.set(p.student_id as string, set);
    }
  }
  const sum = <T,>(rows: T[] | null, key: (r: T) => string, val: (r: T) => number) => {
    const m = new Map<string, number>();
    for (const r of rows ?? []) m.set(key(r), (m.get(key(r)) ?? 0) + val(r));
    return m;
  };
  const quizSum = new Map<string, { s: number; n: number }>();
  for (const a of attempts.data ?? []) {
    const q = quizSum.get(a.student_id as string) ?? { s: 0, n: 0 };
    q.s += Number(a.score_percent);
    q.n++;
    quizSum.set(a.student_id as string, q);
  }
  const subCount = sum(subs.data, (r) => r.student_id as string, () => 1);
  const tutorCount = sum(tutor.data, (r) => r.student_id as string, () => 1);
  const pts = sum(points.data, (r) => r.student_id as string, (r) => r.points as number);
  const last = new Map<string, string>();
  for (const e of events.data ?? []) if (!last.has(e.student_id as string)) last.set(e.student_id as string, e.created_at as string);

  const rows: OverviewRow[] = students.map((s) => ({
    id: s.id,
    research_id: s.research_id,
    full_name: s.full_name,
    unitsMastered: mastered.get(s.id)?.size ?? 0,
    completionPercent: units.length ? Math.round(((mastered.get(s.id)?.size ?? 0) / units.length) * 100) : 0,
    avgQuizScore: quizSum.has(s.id) ? Math.round((quizSum.get(s.id)!.s / quizSum.get(s.id)!.n) * 10) / 10 : null,
    submissions: subCount.get(s.id) ?? 0,
    tutorQuestions: tutorCount.get(s.id) ?? 0,
    points: pts.get(s.id) ?? 0,
    lastActive: last.get(s.id) ?? null,
  }));

  const completionByUnit = units.map((u) => ({
    title: u.title,
    percent: students.length ? Math.round((students.filter((s) => mastered.get(s.id)?.has(u.slug)).length / students.length) * 100) : 0,
  }));
  const withScores = rows.filter((r) => r.avgQuizScore != null);
  return {
    rows,
    completionByUnit,
    averages: {
      students: students.length,
      activeLast7Days: rows.filter((r) => r.lastActive && Date.now() - new Date(r.lastActive).getTime() < 7 * 86_400_000).length,
      avgQuiz: withScores.length ? Math.round((withScores.reduce((a, r) => a + r.avgQuizScore!, 0) / withScores.length) * 10) / 10 : null,
      avgCompletion: rows.length ? Math.round(rows.reduce((a, r) => a + r.completionPercent, 0) / rows.length) : 0,
    },
  };
}

export async function loadWeakTopics(students: StudentInfo[]) {
  const { data } = await selectAll(() => admin().from("quiz_attempt_items").select("student_id, question_id, correct, quiz_questions!inner(topic_tag, stem, pool)"));
  type Row = { student_id: string; question_id: string; correct: boolean; quiz_questions: { topic_tag: string | null; stem: string; pool: string } };
  const rows = (data ?? []) as unknown as Row[];

  const cell = new Map<string, { c: number; n: number }>();
  const topics = new Set<string>();
  const question = new Map<string, { stem: string; c: number; n: number }>();
  for (const r of rows) {
    const topic = r.quiz_questions.topic_tag;
    if (topic) {
      topics.add(topic);
      const k = `${topic}|${r.student_id}`;
      const v = cell.get(k) ?? { c: 0, n: 0 };
      v.n++;
      if (r.correct) v.c++;
      cell.set(k, v);
    }
    const q = question.get(r.question_id) ?? { stem: r.quiz_questions.stem, c: 0, n: 0 };
    q.n++;
    if (r.correct) q.c++;
    question.set(r.question_id, q);
  }
  const topicList = [...topics].sort();
  return {
    topics: topicList,
    students: students.map((s) => s.research_id),
    matrix: topicList.map((t) => students.map((s) => {
      const v = cell.get(`${t}|${s.id}`);
      return v ? Math.round((v.c / v.n) * 100) : null;
    })),
    mostMissed: [...question.values()]
      .filter((q) => q.n >= 3)
      .map((q) => ({ stem: q.stem, missedPercent: Math.round(((q.n - q.c) / q.n) * 100), answers: q.n }))
      .sort((a, b) => b.missedPercent - a.missedPercent)
      .slice(0, 10),
  };
}

export async function loadResultStats() {
  const db = admin();
  const { data } = await selectAll(() => db.from("extracted_results").select("submission_id, student_id, final_values, raw_extraction, corrected_fields, source").eq("student_confirmed", true));
  const rows = (data ?? []) as { final_values: ResultValues; raw_extraction: ResultValues | null; corrected_fields: string[]; source: string }[];
  const defects = { porosity: 0, spatter: 0, inclusion: 0 };
  const sums: Record<string, { s: number; n: number; lowest: number }> = Object.fromEntries(PARAM_KEYS.map((k) => [k, { s: 0, n: 0, lowest: 0 }]));
  let corrections = 0;
  let visionRows = 0;
  for (const r of rows) {
    const v = r.final_values;
    for (const d of ["porosity", "spatter", "inclusion"] as const) if (v.defects?.[d]?.flagged) defects[d]++;
    let lowestKey: string | null = null;
    let lowest = Infinity;
    for (const k of PARAM_KEYS) {
      const sc = v.technique?.[k]?.score;
      if (typeof sc === "number") {
        sums[k].s += sc;
        sums[k].n++;
        if (sc < lowest) {
          lowest = sc;
          lowestKey = k;
        }
      }
    }
    if (lowestKey) sums[lowestKey].lowest++;
    if (r.source === "vision") {
      visionRows++;
      if ((r.corrected_fields ?? []).length > 0) corrections++;
    }
  }
  return {
    count: rows.length,
    defects,
    params: PARAM_KEYS.map((k) => ({ key: k, label: PARAM_LABELS[k], average: sums[k].n ? Math.round((sums[k].s / sums[k].n) * 10) / 10 : null, lowestCount: sums[k].lowest })),
    extraction: { visionRows, withCorrections: corrections },
  };
}

// ----------------------------------------------------------------------------------------------
// Tutor analytics (the only place sources are shown)
// ----------------------------------------------------------------------------------------------
export async function loadTutorAnalytics(students: StudentInfo[]) {
  const db = admin();
  const [{ data: msgs }, { data: metas }, { data: unanswered }, { data: docs }, { data: chunks }] = await Promise.all([
    selectAll(() => db.from("tutor_messages").select("id, student_id, role, text, created_at").order("created_at", { ascending: false }), 20_000),
    selectAll(() => db.from("tutor_message_meta").select("*"), 20_000),
    db.from("unanswered_questions").select("id, student_id, question, reason, resolved, created_at").order("created_at", { ascending: false }).limit(500),
    db.from("documents").select("id, title"),
    selectAll(() => db.from("chunks").select("id, document_id, section_title, page")),
  ]);
  const rid = new Map(students.map((s) => [s.id, s.research_id]));
  const docTitle = new Map((docs ?? []).map((d) => [d.id as string, d.title as string]));
  const chunkInfo = new Map((chunks ?? []).map((c) => [c.id as string, { doc: docTitle.get(c.document_id as string) ?? "?", section: (c.section_title as string) ?? "", page: c.page as number | null }]));
  const metaByMsg = new Map((metas ?? []).map((m) => [m.message_id as string, m]));

  const studentMsgs = (msgs ?? []).filter((m) => m.role === "student");
  const tutorMsgs = (msgs ?? []).filter((m) => m.role === "tutor");

  const perDay = new Map<string, number>();
  for (const m of studentMsgs) {
    const d = (m.created_at as string).slice(0, 10);
    perDay.set(d, (perDay.get(d) ?? 0) + 1);
  }

  const bloom = new Map<string, Record<string, number>>();
  for (const meta of metas ?? []) {
    if (!meta.bloom_level) continue;
    const r = bloom.get(meta.student_id as string) ?? {};
    r[meta.bloom_level as string] = (r[meta.bloom_level as string] ?? 0) + 1;
    bloom.set(meta.student_id as string, r);
  }

  const rag = (metas ?? []).filter((m) => m.mode !== "canned");
  const ungrounded = rag.filter((m) => m.grounded_flag === false).length;

  const answers = tutorMsgs.slice(0, 200).map((m) => {
    const meta = metaByMsg.get(m.id as string);
    const sources = ((meta?.retrieved_chunk_ids as string[]) ?? []).map((id) => chunkInfo.get(id)).filter((x): x is NonNullable<typeof x> => !!x);
    return {
      research_id: rid.get(m.student_id as string) ?? "?",
      at: m.created_at as string,
      text: m.text as string,
      grounded: meta?.grounded_flag as boolean | null,
      mode: (meta?.mode as string) ?? "",
      bloom: (meta?.bloom_level as string) ?? "",
      sources: [...new Set(sources.map((s) => `${s.doc}${s.section ? ` / ${s.section}` : ""}${s.page ? ` p.${s.page}` : ""}`))],
    };
  });

  return {
    totalQuestions: studentMsgs.length,
    perDay: [...perDay.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-30),
    bloomByStudent: students.map((s) => ({ research_id: s.research_id, counts: bloom.get(s.id) ?? {} })),
    ragAnswers: rag.length,
    ungroundedAnswers: ungrounded,
    ungroundedShare: rag.length ? Math.round((ungrounded / rag.length) * 100) : 0,
    unanswered: (unanswered ?? []).map((u) => ({ id: u.id as string, research_id: rid.get(u.student_id as string) ?? "?", question: u.question as string, reason: (u.reason as string) ?? "", resolved: u.resolved as boolean, at: u.created_at as string })),
    answers,
  };
}

// ----------------------------------------------------------------------------------------------
// Surveys
// ----------------------------------------------------------------------------------------------
export async function loadSurveySummary(students: StudentInfo[]) {
  const { data } = await admin().from("survey_responses").select("student_id, survey_key, scores, responses, completed_at");
  const rid = new Map(students.map((s) => [s.id, s.research_id]));
  const rows = (data ?? []).map((r) => ({ research_id: rid.get(r.student_id as string) ?? "?", key: r.survey_key as string, scores: r.scores as Record<string, number>, responses: r.responses as Record<string, number>, at: r.completed_at as string }));
  const summary: Record<string, { n: number; means: Record<string, number> }> = {};
  for (const r of rows) {
    const s = (summary[r.key] ??= { n: 0, means: {} });
    s.n++;
    for (const [k, v] of Object.entries(r.scores)) s.means[k] = (s.means[k] ?? 0) + v;
  }
  for (const s of Object.values(summary)) for (const k of Object.keys(s.means)) s.means[k] = Math.round((s.means[k] / s.n) * 100) / 100;
  return { rows, summary };
}

// ----------------------------------------------------------------------------------------------
// One student
// ----------------------------------------------------------------------------------------------
export async function loadStudentDetail(studentId: string) {
  const db = admin();
  const [{ data: attempts }, { data: subs }, { data: results }, { data: badges }, { data: tutor }, { data: metas }, { data: progress }, { data: points }] = await Promise.all([
    db.from("quiz_attempts").select("id, kind, score_percent, correct_count, total_count, started_at, finished_at, status, unit_id").eq("student_id", studentId).order("started_at", { ascending: false }),
    db.from("exercise_submissions").select("id, exercise_id, attempt_number, status, created_at, reject_reason, exercises(title)").eq("student_id", studentId).order("created_at", { ascending: false }),
    db.from("extracted_results").select("submission_id, final_values, raw_extraction, corrected_fields, source, student_confirmed").eq("student_id", studentId),
    db.from("badges").select("badge_key, awarded_at").eq("student_id", studentId),
    db.from("tutor_messages").select("id, role, text, created_at").eq("student_id", studentId).order("created_at", { ascending: false }).limit(60),
    db.from("tutor_message_meta").select("bloom_level, grounded_flag, flagged_unanswered, mode").eq("student_id", studentId),
    db.from("student_progress").select("unit_slug, quiz_mastered, exercise_done, theory_done, best_quiz_score, theory_seconds").eq("student_id", studentId),
    db.from("points_events").select("points").eq("student_id", studentId),
  ]);

  const resBySub = new Map((results ?? []).map((r) => [r.submission_id as string, r]));
  const submissions = [] as { id: string; exerciseId: string; exerciseTitle: string; attempt: number; status: string; createdAt: string; values: ResultValues | null; corrected: number; imageUrls: string[] }[];
  for (const s of subs ?? []) {
    const { data: imgs } = await db.from("submission_images").select("storage_path").eq("submission_id", s.id).order("position");
    const paths = (imgs ?? []).map((i) => i.storage_path as string);
    const signed = paths.length ? (await db.storage.from("submissions").createSignedUrls(paths, 3600)).data ?? [] : [];
    const r = resBySub.get(s.id as string);
    submissions.push({
      id: s.id as string,
      exerciseId: s.exercise_id as string,
      exerciseTitle: ((s as unknown as { exercises: { title: string } | null }).exercises?.title as string) ?? "Exercise",
      attempt: s.attempt_number as number,
      status: s.status as string,
      createdAt: s.created_at as string,
      values: r?.student_confirmed ? (r.final_values as ResultValues) : null,
      corrected: ((r?.corrected_fields as string[]) ?? []).length,
      imageUrls: signed.map((x) => x.signedUrl).filter((x): x is string => !!x).map(toPublicUrl),
    });
  }

  const bloom: Record<string, number> = {};
  for (const m of metas ?? []) if (m.bloom_level) bloom[m.bloom_level as string] = (bloom[m.bloom_level as string] ?? 0) + 1;

  return {
    attempts: attempts ?? [],
    submissions,
    badges: badges ?? [],
    progress: progress ?? [],
    points: (points ?? []).reduce((a, p) => a + (p.points as number), 0),
    tutor: {
      questions: (tutor ?? []).filter((m) => m.role === "student").length,
      bloom,
      unanswered: (metas ?? []).filter((m) => m.flagged_unanswered).length,
      ungrounded: (metas ?? []).filter((m) => m.grounded_flag === false).length,
      recent: (tutor ?? []).filter((m) => m.role === "student").slice(0, 10).map((m) => ({ text: m.text as string, at: m.created_at as string })),
    },
    flatten,
  };
}
