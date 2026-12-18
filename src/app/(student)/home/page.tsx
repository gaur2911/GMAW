import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getCourse, loadTestAttempts, computeTestStates } from "@/lib/progress";
import { getGameState, classProgress } from "@/lib/gamification";
import { getSettings } from "@/lib/settings";
import { pendingSurveys } from "@/lib/surveys/service";
import { nextStep } from "@/lib/nextStep";
import { admin } from "@/lib/supabase/admin";
import { Alert, Card, EmptyState, LinkButton, PageTitle, Pill, ProgressBar } from "@/components/ui";
import { ProgressMap } from "@/components/ProgressMap";

export const metadata = { title: "Home" };

export default async function HomePage() {
  const s = await requireStudent();
  // One round of parallel queries instead of several one after another.
  const [course, game, surveys, settings, attempts] = await Promise.all([
    getCourse(s.userId),
    getGameState(s.userId),
    pendingSurveys(s.userId),
    getSettings(),
    loadTestAttempts(s.userId),
  ]);
  const tests = course ? computeTestStates(attempts, course, settings) : null;
  const step = course && tests ? nextStep(course, tests) : null;

  const mastered = course?.units.filter((u) => u.quiz_mastered).length ?? 0;
  const total = course?.units.length ?? 0;

  // Optional, opt-in class board: a progress bar and the top few initials, never a list of the weakest.
  let board: { percent: number; top: { id: string; points: number }[] } | null = null;
  if (settings.leaderboard_enabled && s.student.profile_data?.leaderboard_optin === true) {
    const cp = await classProgress();
    const { data: opted } = await admin().from("students").select("id, research_id, profile_data");
    const optedIds = (opted ?? []).filter((o) => (o.profile_data as { leaderboard_optin?: boolean })?.leaderboard_optin === true);
    const { data: pts } = await admin().from("points_events").select("student_id, points").in("student_id", optedIds.map((o) => o.id as string));
    const sums = new Map<string, number>();
    for (const p of pts ?? []) sums.set(p.student_id as string, (sums.get(p.student_id as string) ?? 0) + (p.points as number));
    const top = optedIds
      .map((o) => ({ id: o.research_id as string, points: sums.get(o.id as string) ?? 0 }))
      .sort((a, b) => b.points - a.points)
      .slice(0, 5);
    board = { percent: cp.percent, top };
  }

  return (
    <div className="space-y-5">
      <PageTitle title={t("home.title")} subtitle={t("home.greeting", { name: s.student.full_name.split(" ")[0] })} />

      <Card className="space-y-2">
        <div className="flex items-center justify-between">
          <p className="font-semibold">{t("header.level", { level: game.level, name: game.levelName })}</p>
          <Pill tone="primary">{t("home.streak", { n: game.streak })}</Pill>
        </div>
        <ProgressBar percent={game.levelProgressPercent} label={t("home.levelProgress")} />
        <p className="text-sm text-muted">
          {game.nextLevelName ? t("home.nextLevel", { points: (game.nextLevelAt ?? 0) - game.points, name: game.nextLevelName }) : t("home.topLevel")}
        </p>
      </Card>

      {!course ? (
        <EmptyState title={t("home.noCourse")} text={t("home.noCourseText")} />
      ) : (
        <>
          {step ? (
            <Card className="space-y-3 border-primary">
              <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t("home.nextStep")}</p>
              <h2 className="text-xl font-bold">{step.title}</h2>
              <p className="text-muted">{step.detail}</p>
              <LinkButton href={step.href} className="w-full">
                {step.cta}
              </LinkButton>
            </Card>
          ) : null}

          {surveys.map((sv) => (
            <Alert key={sv.key} tone="info">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{t("home.survey", { title: sv.title })}</span>
                <LinkButton href={`/surveys/${sv.key}`} variant="secondary">
                  {t("home.surveyStart")}
                </LinkButton>
              </div>
            </Alert>
          ))}

          <Card className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">{t("home.map")}</h2>
              <span className="text-sm text-muted">{t("home.unitsMastered", { n: mastered, total })}</span>
            </div>
            <ProgressMap course={course} />
            <p className="text-sm text-muted">{t("home.choiceHint")}</p>
          </Card>

          {tests ? (
            <Card className="space-y-2">
              <h2 className="text-lg font-semibold">{t("home.tests")}</h2>
              <ul className="space-y-2">
                {(["pre", "post", "retention"] as const).map((k) => (
                  <li key={k} className="flex items-center justify-between gap-2">
                    <span>{t(`tests.${k}`)}</span>
                    {tests[k].done ? (
                      <Pill tone="success">{t("tests.done")}</Pill>
                    ) : tests[k].unlocked ? (
                      <Link href={`/tests/${k}`} className="font-semibold text-primary underline">
                        {t("tests.start")}
                      </Link>
                    ) : (
                      <span className="text-sm text-muted">{tests[k].lockedReason}</span>
                    )}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}

          {board ? (
            <Card className="space-y-2">
              <h2 className="text-lg font-semibold">{t("home.class")}</h2>
              <ProgressBar percent={board.percent} label={t("home.class")} tone="success" />
              <p className="text-sm text-muted">{t("home.classProgress", { n: board.percent })}</p>
              <ul className="text-sm">
                {board.top.map((b) => (
                  <li key={b.id}>
                    {b.id}: {t("header.points", { n: b.points })}
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </>
      )}
    </div>
  );
}
