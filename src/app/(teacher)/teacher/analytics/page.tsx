import Link from "next/link";
import { t } from "@/lib/i18n";
import { loadOverview, loadPrePost, loadResultStats, loadStudents, loadSurveySummary, loadTutorAnalytics, loadWeakTopics } from "@/lib/analytics";
import { Alert, Card, EmptyState, PageTitle } from "@/components/ui";
import { UnansweredList } from "./UnansweredList";

export const dynamic = "force-dynamic";
export const metadata = { title: "Analytics" };

const TABS = ["overview", "learning", "tutor", "research"] as const;
type Tab = (typeof TABS)[number];

function cellTone(p: number | null) {
  if (p == null) return "bg-surface-2 text-muted";
  if (p < 50) return "bg-danger-soft text-danger";
  if (p < 75) return "bg-warn-soft text-warn";
  return "bg-success-soft text-success";
}

function Bar({ percent }: { percent: number }) {
  return (
    <div className="h-3 w-full overflow-hidden rounded bg-surface-2" role="img" aria-label={`${percent} percent`}>
      <div className="h-full rounded bg-primary" style={{ width: `${percent}%` }} />
    </div>
  );
}

export default async function AnalyticsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab: raw } = await searchParams;
  const tab: Tab = (TABS as readonly string[]).includes(raw ?? "") ? (raw as Tab) : "overview";
  const students = await loadStudents();

  return (
    <div className="space-y-5">
      <PageTitle
        title={t("analytics.title")}
        subtitle={t("analytics.subtitle")}
        action={
          <div className="flex flex-wrap gap-2">
            <a href="/api/teacher/export?kind=all" className="inline-flex min-h-11 items-center rounded-xl bg-primary px-4 font-semibold text-primary-fg">
              {t("analytics.exportAll")}
            </a>
            <a href="/api/teacher/export?kind=pdf" className="inline-flex min-h-11 items-center rounded-xl border border-border px-4 font-semibold hover:bg-surface-2">
              {t("analytics.exportPdf")}
            </a>
          </div>
        }
      />
      <nav aria-label="Analytics sections" className="flex flex-wrap gap-2">
        {TABS.map((k) => (
          <Link key={k} href={`/teacher/analytics?tab=${k}`} aria-current={tab === k ? "page" : undefined} className={`inline-flex min-h-11 items-center rounded-xl px-4 font-semibold ${tab === k ? "bg-primary text-primary-fg" : "border border-border hover:bg-surface-2"}`}>
            {t(`analytics.tab.${k}`)}
          </Link>
        ))}
      </nav>

      {students.length === 0 ? <EmptyState title={t("analytics.noStudents")} text={t("analytics.noStudentsText")} /> : null}
      {students.length > 0 && tab === "overview" ? <Overview students={students} /> : null}
      {students.length > 0 && tab === "learning" ? <Learning students={students} /> : null}
      {students.length > 0 && tab === "tutor" ? <Tutor students={students} /> : null}
      {students.length > 0 && tab === "research" ? <Research students={students} /> : null}
    </div>
  );
}

type Students = Awaited<ReturnType<typeof loadStudents>>;

async function Overview({ students }: { students: Students }) {
  const o = await loadOverview(students);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [t("analytics.students"), o.averages.students],
          [t("analytics.active7"), o.averages.activeLast7Days],
          [t("analytics.avgQuiz"), o.averages.avgQuiz ?? "-"],
          [t("analytics.avgCompletion"), `${o.averages.avgCompletion}%`],
        ].map(([label, value]) => (
          <Card key={label as string}>
            <p className="text-sm text-muted">{label}</p>
            <p className="text-2xl font-bold">{value}</p>
          </Card>
        ))}
      </div>
      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("analytics.completionByUnit")}</h2>
        {o.completionByUnit.length === 0 ? <p className="text-muted">{t("analytics.noCourse")}</p> : null}
        {o.completionByUnit.map((u) => (
          <div key={u.title} className="grid grid-cols-[1fr_8rem_3rem] items-center gap-3">
            <span className="truncate">{u.title}</span>
            <Bar percent={u.percent} />
            <span className="text-right text-sm">{u.percent}%</span>
          </div>
        ))}
      </Card>
      <Card className="overflow-x-auto">
        <h2 className="mb-2 text-lg font-semibold">{t("analytics.studentsTable")}</h2>
        <table className="w-full min-w-[40rem] text-left">
          <thead>
            <tr className="border-b border-border text-sm text-muted">
              {["id", "name", "mastered", "completion", "quiz", "results", "tutor", "points", "last"].map((c) => (
                <th key={c} className="py-2 pr-3">
                  {t(`analytics.col.${c}`)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {o.rows.map((r) => (
              <tr key={r.id} className="border-b border-border">
                <td className="py-2 pr-3 font-mono">{r.research_id}</td>
                <td className="py-2 pr-3">
                  <Link href={`/teacher/analytics/students/${r.id}`} className="font-semibold text-primary underline">
                    {r.full_name}
                  </Link>
                </td>
                <td className="py-2 pr-3">{r.unitsMastered}</td>
                <td className="py-2 pr-3">{r.completionPercent}%</td>
                <td className="py-2 pr-3">{r.avgQuizScore ?? "-"}</td>
                <td className="py-2 pr-3">{r.submissions}</td>
                <td className="py-2 pr-3">{r.tutorQuestions}</td>
                <td className="py-2 pr-3">{r.points}</td>
                <td className="py-2 pr-3 text-sm">{r.lastActive ? new Date(r.lastActive).toLocaleDateString("en-IN") : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

async function Learning({ students }: { students: Students }) {
  const [weak, results] = await Promise.all([loadWeakTopics(students), loadResultStats()]);
  return (
    <div className="space-y-5">
      <Card className="space-y-2 overflow-x-auto">
        <h2 className="text-lg font-semibold">{t("analytics.heatmap")}</h2>
        <p className="text-sm text-muted">{t("analytics.heatmapHint")}</p>
        {weak.topics.length === 0 ? (
          <p className="text-muted">{t("analytics.noQuizData")}</p>
        ) : (
          <table className="text-sm">
            <thead>
              <tr>
                <th className="p-1 text-left">{t("analytics.topic")}</th>
                {weak.students.map((s) => (
                  <th key={s} className="p-1 font-mono">
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weak.topics.map((topic, i) => (
                <tr key={topic}>
                  <th scope="row" className="whitespace-nowrap p-1 text-left font-normal">
                    {topic.replace(/-/g, " ")}
                  </th>
                  {weak.matrix[i].map((p, j) => (
                    <td key={j} className={`min-w-10 p-1 text-center ${cellTone(p)}`}>
                      {p == null ? "-" : p}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.mostMissed")}</h2>
        {weak.mostMissed.length === 0 ? <p className="text-muted">{t("analytics.noQuizData")}</p> : null}
        <ol className="list-decimal space-y-2 pl-5">
          {weak.mostMissed.map((q) => (
            <li key={q.stem}>
              {q.stem} <span className="text-sm text-muted">({t("analytics.missed", { n: q.missedPercent, answers: q.answers })})</span>
            </li>
          ))}
        </ol>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("analytics.resultsTitle", { n: results.count })}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="mb-1 font-semibold">{t("analytics.defects")}</h3>
            <ul>
              <li>Porosity: {results.defects.porosity}</li>
              <li>Spatter: {results.defects.spatter}</li>
              <li>Inclusion: {results.defects.inclusion}</li>
            </ul>
          </div>
          <div>
            <h3 className="mb-1 font-semibold">{t("analytics.paramWeakness")}</h3>
            <ul>
              {results.params.map((p) => (
                <li key={p.key}>
                  {p.label}: {t("analytics.paramLine", { avg: p.average ?? "-", n: p.lowestCount })}
                </li>
              ))}
            </ul>
          </div>
        </div>
        <p className="text-sm text-muted">{t("analytics.extractionLine", { v: results.extraction.visionRows, c: results.extraction.withCorrections })}</p>
      </Card>
    </div>
  );
}

const BLOOM = ["remember", "understand", "apply", "analyse", "evaluate", "create"];

async function Tutor({ students }: { students: Students }) {
  const tutor = await loadTutorAnalytics(students);
  const maxDay = Math.max(1, ...tutor.perDay.map(([, n]) => n));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Card>
          <p className="text-sm text-muted">{t("analytics.tutorQuestions")}</p>
          <p className="text-2xl font-bold">{tutor.totalQuestions}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("analytics.ragAnswers")}</p>
          <p className="text-2xl font-bold">{tutor.ragAnswers}</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("analytics.ungrounded")}</p>
          <p className="text-2xl font-bold">{tutor.ungroundedShare}%</p>
        </Card>
        <Card>
          <p className="text-sm text-muted">{t("analytics.unansweredCount")}</p>
          <p className="text-2xl font-bold">{tutor.unanswered.filter((u) => !u.resolved).length}</p>
        </Card>
      </div>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.volume")}</h2>
        {tutor.perDay.length === 0 ? <p className="text-muted">{t("analytics.noTutor")}</p> : null}
        <ul className="space-y-1">
          {tutor.perDay.map(([day, n]) => (
            <li key={day} className="grid grid-cols-[6rem_1fr_2rem] items-center gap-2 text-sm">
              <span>{day}</span>
              <Bar percent={(n / maxDay) * 100} />
              <span className="text-right">{n}</span>
            </li>
          ))}
        </ul>
      </Card>

      <Card className="space-y-2 overflow-x-auto">
        <h2 className="text-lg font-semibold">{t("analytics.bloom")}</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="py-2">{t("analytics.col.id")}</th>
              {BLOOM.map((b) => (
                <th key={b} className="py-2 capitalize">
                  {b}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {tutor.bloomByStudent.map((r) => (
              <tr key={r.research_id} className="border-b border-border">
                <td className="py-1 font-mono">{r.research_id}</td>
                {BLOOM.map((b) => (
                  <td key={b} className="py-1">
                    {(r.counts as Record<string, number>)[b] ?? 0}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.unanswered")}</h2>
        <p className="text-sm text-muted">{t("analytics.unansweredHint")}</p>
        <UnansweredList items={tutor.unanswered} />
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("analytics.sources")}</h2>
        <Alert tone="info">{t("analytics.sourcesHint")}</Alert>
        <ul className="space-y-3">
          {tutor.answers.slice(0, 40).map((a, i) => (
            <li key={i} className="border-b border-border pb-2">
              <p className="text-sm text-muted">
                {a.research_id} · {new Date(a.at).toLocaleString("en-IN")} · {a.mode || "-"} · {a.bloom || "-"} · {a.grounded === false ? t("analytics.notGrounded") : a.grounded ? t("analytics.grounded") : "-"}
              </p>
              <p className="line-clamp-3">{a.text}</p>
              {a.sources.length > 0 ? <p className="text-sm text-info">{t("analytics.sourcesLabel")} {a.sources.join(" · ")}</p> : null}
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

async function Research({ students }: { students: Students }) {
  const [pp, surveys] = await Promise.all([loadPrePost(students), loadSurveySummary(students)]);
  const f = (n: number | null, d = 1) => (n == null ? "-" : (Math.round(n * 10 ** d) / 10 ** d).toString());
  return (
    <div className="space-y-5">
      <Card className="space-y-3 overflow-x-auto">
        <h2 className="text-lg font-semibold">{t("analytics.prepost")}</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <p className="text-sm text-muted">{t("analytics.classPre")}</p>
            <p className="text-xl font-bold">{f(pp.classPre)}</p>
          </div>
          <div>
            <p className="text-sm text-muted">{t("analytics.classPost")}</p>
            <p className="text-xl font-bold">{f(pp.classPost)}</p>
          </div>
          <div>
            <p className="text-sm text-muted">{t("analytics.classGain")}</p>
            <p className="text-xl font-bold">{f(pp.classGain, 2)}</p>
          </div>
          <div>
            <p className="text-sm text-muted">{t("analytics.meanGain")}</p>
            <p className="text-xl font-bold">{f(pp.meanStudentGain, 2)}</p>
          </div>
        </div>
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-border text-sm text-muted">
              <th className="py-2">{t("analytics.col.id")}</th>
              <th className="py-2">{t("analytics.pre")}</th>
              <th className="py-2">{t("analytics.post")}</th>
              <th className="py-2">{t("analytics.retention")}</th>
              <th className="py-2">{t("analytics.nGain")}</th>
            </tr>
          </thead>
          <tbody>
            {pp.rows.map((r) => (
              <tr key={r.research_id} className="border-b border-border">
                <td className="py-1 font-mono">{r.research_id}</td>
                <td className="py-1">{f(r.pre)}</td>
                <td className="py-1">{f(r.post)}</td>
                <td className="py-1">{f(r.retention)}</td>
                <td className="py-1">{f(r.nGain, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("analytics.surveys")}</h2>
        {Object.keys(surveys.summary).length === 0 ? <p className="text-muted">{t("analytics.noSurveys")}</p> : null}
        {Object.entries(surveys.summary).map(([key, s]) => (
          <div key={key}>
            <h3 className="font-semibold">
              {key.toUpperCase()} <span className="font-normal text-muted">(n = {s.n})</span>
            </h3>
            <p>
              {Object.entries(s.means)
                .map(([k, v]) => `${k.replace(/_/g, " ")}: ${v}`)
                .join(" · ")}
            </p>
          </div>
        ))}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("analytics.exports")}</h2>
        <p className="text-sm text-muted">{t("analytics.exportsHint")}</p>
        <ul className="grid gap-2 sm:grid-cols-2">
          {["participants", "prepost", "quiz_items", "submissions", "tutor_log", "unanswered", "surveys", "engagement", "events"].map((k) => (
            <li key={k}>
              <a href={`/api/teacher/export?kind=${k}`} className="inline-flex min-h-11 w-full items-center rounded-xl border border-border px-4 font-medium hover:bg-surface-2">
                {t(`analytics.export.${k}`)}
              </a>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}
