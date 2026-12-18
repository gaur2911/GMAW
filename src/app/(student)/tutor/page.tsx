import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { PageTitle } from "@/components/ui";
import { TutorChat } from "@/components/TutorChat";

export const dynamic = "force-dynamic";
export const metadata = { title: "Tutor" };

export default async function TutorPage() {
  await requireStudent();
  return (
    <div className="space-y-3">
      <PageTitle title={t("tutor.title")} subtitle={t("tutor.subtitle")} />
      <div className="h-[calc(100dvh-15rem)] min-h-96 rounded-2xl border border-border bg-surface p-3">
        <TutorChat />
      </div>
    </div>
  );
}
