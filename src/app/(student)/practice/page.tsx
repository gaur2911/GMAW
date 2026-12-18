import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { PageTitle } from "@/components/ui";
import { QuizGate } from "@/components/QuizGate";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice" };

/** Adaptive practice: ten questions weighted toward the topics the student finds hardest. */
export default async function PracticePage({ searchParams }: { searchParams: Promise<{ topic?: string }> }) {
  await requireStudent();
  const { topic } = await searchParams;
  return (
    <div className="space-y-4">
      <PageTitle title={t("practice.title")} />
      <QuizGate
        intro={topic ? t("practice.topicIntro", { topic: topic.replace(/-/g, " ") }) : t("practice.intro")}
        startLabel={t("quiz.start")}
        runner={{
          start: topic ? { kind: "weakness", topic } : { kind: "practice" },
          backHref: "/learn",
          backLabel: t("common.back"),
        }}
      />
    </div>
  );
}
