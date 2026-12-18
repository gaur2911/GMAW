import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { Alert, Card, EmptyState, PageTitle, Pill } from "@/components/ui";
import { Markdown } from "@/components/Markdown";

export const dynamic = "force-dynamic";
export const metadata = { title: "Course preview" };

/** Read-only preview of the AI-generated course. The teacher cannot edit it; it is regenerated when the knowledge base changes. */
export default async function CoursePreview({ searchParams }: { searchParams: Promise<{ v?: string }> }) {
  const { v } = await searchParams;
  const db = admin();
  const { data: versions } = await db.from("course_versions").select("*").order("version", { ascending: false }).limit(10);
  if (!versions || versions.length === 0) return (
    <>
      <PageTitle title={t("course.title")} />
      <EmptyState title={t("course.none")} text={t("course.noneText")} />
    </>
  );
  const version = versions.find((x) => String(x.version) === v) ?? versions.find((x) => x.is_active) ?? versions[0];

  const [{ data: modules }, { data: units }] = await Promise.all([
    db.from("modules").select("*").eq("course_version_id", version.id).order("position"),
    db.from("units").select("*").eq("course_version_id", version.id).order("position"),
  ]);
  const { data: srcDocs } = await db.from("documents").select("id, title");
  const docTitle = new Map((srcDocs ?? []).map((d) => [d.id as string, d.title as string]));
  const unitIds = (units ?? []).map((u) => u.id as string);
  const [{ data: theory }, { data: questions }, { data: exercises }] = await Promise.all([
    unitIds.length ? db.from("theory_items").select("*").in("unit_id", unitIds).order("position") : { data: [] },
    db.from("quiz_questions").select("*").eq("course_version_id", version.id).order("position"),
    unitIds.length ? db.from("exercises").select("*").in("unit_id", unitIds) : { data: [] },
  ]);

  const poolCount = (pool: string, form?: string) => (questions ?? []).filter((q) => q.pool === pool && (!form || q.form === form)).length;

  return (
    <div className="space-y-5">
      <PageTitle title={t("course.title")} subtitle={t("course.subtitle")} />
      <div className="flex flex-wrap gap-2">
        {versions.map((x) => (
          <a key={x.id as string} href={`/teacher/course?v=${x.version}`} className={`inline-flex min-h-11 items-center rounded-xl px-4 font-semibold ${x.id === version.id ? "bg-primary text-primary-fg" : "border border-border hover:bg-surface-2"}`}>
            {t("course.version", { n: x.version })} {x.is_active ? `(${t("course.active")})` : ""}
          </a>
        ))}
      </div>
      <Card className="space-y-1">
        <p>
          <Pill tone={version.status === "ready" ? "success" : version.status === "failed" ? "danger" : "info"}>{version.status as string}</Pill>{" "}
          {t("course.created", { date: new Date(version.created_at as string).toLocaleString("en-IN") })}
        </p>
        <p className="text-sm text-muted">{t("course.counts", { u: (units ?? []).length, tb: poolCount("testbank"), a: poolCount("testbank", "A"), b: poolCount("testbank", "B"), m: poolCount("misconception") })}</p>
        {version.notes ? <Alert tone="warn">{version.notes as string}</Alert> : null}
      </Card>

      {(modules ?? []).map((m) => (
        <section key={m.id as string} className="space-y-2">
          <h2 className="text-xl font-bold">
            {m.position as number}. {m.title as string}
          </h2>
          <div className="flex flex-wrap gap-2 text-sm">
            <Pill tone={m.origin === "addon" ? "warn" : "info"}>{m.origin === "addon" ? t("course.addon") : t("course.base")}</Pill>
            {m.origin === "addon" && m.source_document_id && docTitle.get(m.source_document_id as string) ? <span className="text-muted">{t("course.addonFrom", { title: docTitle.get(m.source_document_id as string)! })}</span> : null}
            {m.status === "archived" ? <Pill tone="neutral">{t("course.archived")}</Pill> : null}
            {m.status === "building" ? <Pill tone="neutral">{t("course.building")}</Pill> : null}
          </div>
          {(units ?? []).filter((u) => u.module_id === m.id).map((u) => {
            const uq = (questions ?? []).filter((q) => q.unit_id === u.id);
            const ex = (exercises ?? []).find((e) => e.unit_id === u.id);
            return (
              <details key={u.id as string} className="rounded-2xl border border-border bg-surface p-4">
                <summary className="cursor-pointer text-lg font-semibold">{u.title as string}</summary>
                <div className="mt-3 space-y-4">
                  <p className="text-muted">{u.summary as string}</p>
                  {(theory ?? []).filter((x) => x.unit_id === u.id).map((x) => (
                    <div key={x.id as string}>
                      <h3 className="font-semibold">
                        {x.heading as string} {x.grounded ? "" : <Pill tone="warn">{t("course.ungrounded")}</Pill>}
                      </h3>
                      <Markdown>{x.body_md as string}</Markdown>
                    </div>
                  ))}
                  <div>
                    <h3 className="font-semibold">{t("course.quiz", { n: uq.length })}</h3>
                    <ol className="list-decimal space-y-2 pl-5">
                      {uq.map((q) => (
                        <li key={q.id as string}>
                          {q.stem as string}
                          <ul className="list-none pl-0 text-sm">
                            {(q.options as { id: string; text: string }[]).map((o) => (
                              <li key={o.id} className={(q.correct_ids as string[]).includes(o.id) ? "font-semibold text-success" : "text-muted"}>
                                {o.id}) {o.text}
                              </li>
                            ))}
                          </ul>
                        </li>
                      ))}
                    </ol>
                  </div>
                  {ex ? (
                    <div>
                      <h3 className="font-semibold">{t("course.exercise")}: {ex.title as string}</h3>
                      <p>{ex.objective as string}</p>
                      <pre className="mt-1 overflow-x-auto rounded-xl bg-surface-2 p-3 text-xs">{JSON.stringify({ setup: ex.setup, targets: ex.targets, steps: ex.machine_steps, afterwards: ex.analysis_checklist }, null, 2)}</pre>
                    </div>
                  ) : null}
                </div>
              </details>
            );
          })}
        </section>
      ))}

      <details className="rounded-2xl border border-border bg-surface p-4">
        <summary className="cursor-pointer text-lg font-semibold">{t("course.fourTier")}</summary>
        <ol className="mt-3 list-decimal space-y-3 pl-5">
          {(questions ?? []).filter((q) => q.pool === "misconception").map((q) => (
            <li key={q.id as string}>
              <b>[{q.form as string}]</b> {q.stem as string}
              <p className="text-sm text-muted">{q.misconception_note as string}</p>
            </li>
          ))}
        </ol>
      </details>
      <details className="rounded-2xl border border-border bg-surface p-4">
        <summary className="cursor-pointer text-lg font-semibold">{t("course.testBank")}</summary>
        <ol className="mt-3 list-decimal space-y-2 pl-5">
          {(questions ?? []).filter((q) => q.pool === "testbank").map((q) => (
            <li key={q.id as string}>
              <b>[{q.form as string}]</b> {q.stem as string} <span className="text-sm text-muted">({q.bloom_level as string})</span>
            </li>
          ))}
        </ol>
      </details>
    </div>
  );
}
