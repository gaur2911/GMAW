import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getCourse } from "@/lib/progress";
import { DIAGRAMS } from "@/lib/diagrams/catalog";
import { DiagramById } from "@/components/diagrams";
import { Card, PageTitle } from "@/components/ui";

export const metadata = { title: "Explore" };

/** The interactive diagrams chosen for one module. Open to any student who can see the module. */
export default async function ExploreModule({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params;
  const s = await requireStudent();
  const course = await getCourse(s.userId);
  const mod = course?.modules.find((m) => m.id === moduleId);
  if (!mod) notFound();

  return (
    <div className="space-y-4">
      <PageTitle title={mod.title} subtitle={t("interactive.module")} />
      <p className="text-muted">{t("interactive.moduleHint")}</p>
      {mod.interactiveIds.length === 0 ? <Card>{t("interactive.none")}</Card> : null}
      {mod.interactiveIds.map((id) => (
        <section key={id} className="space-y-2 rounded-2xl border border-border bg-surface p-3" aria-label={DIAGRAMS.find((d) => d.id === id)?.title ?? id}>
          <h2 className="text-lg font-bold">{DIAGRAMS.find((d) => d.id === id)?.title ?? id}</h2>
          <DiagramById id={id} />
        </section>
      ))}
      <Link href="/learn" className="block text-center font-semibold text-primary underline">
        {t("common.back")}
      </Link>
    </div>
  );
}
