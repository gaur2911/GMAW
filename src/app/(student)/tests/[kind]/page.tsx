import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getCourse, getTestStates } from "@/lib/progress";
import { Alert, LinkButton, PageTitle } from "@/components/ui";
import { TestRunner } from "./TestRunner";

export const dynamic = "force-dynamic";

export default async function TestPage({ params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (kind !== "pre" && kind !== "post" && kind !== "retention") notFound();
  const s = await requireStudent();
  const course = await getCourse(s.userId);
  if (!course) redirect("/home");
  const tests = await getTestStates(s.userId, course);
  const state = tests[kind];

  if (!state.unlocked) {
    return (
      <div className="space-y-4">
        <PageTitle title={t(`tests.${kind}`)} />
        <Alert tone="info">{state.lockedReason}</Alert>
        <LinkButton href="/home" variant="secondary">
          {t("common.back")}
        </LinkButton>
      </div>
    );
  }
  if (state.done && kind !== "retention") {
    return (
      <div className="space-y-4">
        <PageTitle title={t(`tests.${kind}`)} />
        <Alert tone="success">{t("tests.alreadyDone", { n: Math.round(state.scorePercent ?? 0) })}</Alert>
        <LinkButton href="/home">{t("common.back")}</LinkButton>
      </div>
    );
  }
  return (
    <div className="space-y-4">
      <PageTitle title={t(`tests.${kind}`)} subtitle={t(`tests.${kind}Intro`)} />
      <TestRunner kind={kind} />
    </div>
  );
}
