import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getCourse, getTestStates } from "@/lib/progress";
import { Card, EmptyState, LinkButton, PageTitle, Pill } from "@/components/ui";

export const metadata = { title: "Learn" };

const TONE = { locked: "neutral", available: "primary", in_progress: "info", done: "success" } as const;

export default async function LearnPage() {
  const s = await requireStudent();
  const course = await getCourse(s.userId);
  if (!course) return <EmptyState title={t("home.noCourse")} text={t("home.noCourseText")} />;
  const tests = await getTestStates(s.userId, course);

  return (
    <div className="space-y-5">
      <PageTitle title={t("learn.title")} subtitle={t("learn.subtitle")} />

      {!tests.pre.done ? (
        <Card className="space-y-2 border-primary">
          <h2 className="text-lg font-semibold">{t("tests.pre")}</h2>
          <p className="text-muted">{t("learn.preFirst")}</p>
          <LinkButton href="/tests/pre">{t("tests.start")}</LinkButton>
        </Card>
      ) : null}

      {course.modules.map((m, mi) => (
        <section key={m.id} className="space-y-2" aria-label={m.title}>
          {m.origin === "addon" && course.modules[mi - 1]?.origin !== "addon" ? (
            <div className="rounded-2xl border-l-8 border-info bg-info-soft p-3">
              <h2 className="text-lg font-bold text-info">{t("learn.extra")}</h2>
              <p className="text-sm">{t("learn.extraHint")}</p>
            </div>
          ) : null}
          <div>
            <h2 className="text-lg font-bold">
              {m.position}. {m.title}
            </h2>
            {m.summary ? <p className="text-muted">{m.summary}</p> : null}
            {m.interactiveIds.length > 0 ? (
              <Link href={`/learn/explore/${m.id}`} className="mt-1 inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-info bg-info-soft px-3 font-semibold text-info">
                {t("interactive.module")}
              </Link>
            ) : null}
          </div>
          {m.units.map((u) => (
            <Card key={u.id} className="space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold">{u.title}</h3>
                <Pill tone={TONE[u.status]}>{t(`unit.status.${u.status}`)}</Pill>
              </div>
              {u.summary ? <p className="text-sm text-muted">{u.summary}</p> : null}
              {u.status === "locked" ? (
                <p className="text-sm text-muted">{t("unit.lockedHint")}</p>
              ) : (
                <Link href={`/learn/${u.id}`} className="inline-flex min-h-11 items-center font-semibold text-primary underline">
                  {t("unit.open")}
                </Link>
              )}
            </Card>
          ))}
        </section>
      ))}

      <Link href="/diagrams" className="block text-center font-semibold text-primary underline">
        {t("diagrams.link")}
      </Link>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold">{t("practice.title")}</h2>
        <p className="text-muted">{t("practice.text")}</p>
        <LinkButton href="/practice" variant="secondary">
          {t("practice.start")}
        </LinkButton>
      </Card>
    </div>
  );
}
