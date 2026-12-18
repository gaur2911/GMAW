import { t } from "@/lib/i18n";
import { loadUnitForStudent } from "@/lib/unitAccess";
import { admin } from "@/lib/supabase/admin";
import { Card, PageTitle } from "@/components/ui";
import { LessonPager, type LessonItem } from "@/components/lesson/LessonPager";
import { cleanInteractiveIds } from "@/lib/diagrams/catalog";

export const dynamic = "force-dynamic";

export default async function TheoryPage({ params }: { params: Promise<{ unitId: string }> }) {
  const { unitId } = await params;
  const { unit } = await loadUnitForStudent(unitId);
  const db = admin();
  const [{ data: items }, { data: mod }, { data: unitRow }] = await Promise.all([
    db.from("theory_items").select("id, kind, heading, body_md, diagram_ids, data").eq("unit_id", unitId).eq("grounded", true).order("position"),
    db.from("modules").select("id, title, interactive_ids").eq("id", unit.moduleId).maybeSingle(),
    db.from("units").select("objectives").eq("id", unitId).maybeSingle(),
  ]);

  if ((items ?? []).length === 0) {
    return (
      <div className="space-y-4">
        <PageTitle title={unit.title} subtitle={t("theory.subtitle")} />
        <Card>{t("theory.empty")}</Card>
      </div>
    );
  }

  const lesson: LessonItem[] = (items ?? []).map((it) => ({
    id: it.id as string,
    kind: it.kind as LessonItem["kind"],
    heading: it.heading as string,
    body_md: it.body_md as string,
    diagram_ids: (it.diagram_ids as string[]) ?? [],
    data: (it.data as LessonItem["data"]) ?? {},
  }));
  const interactive = cleanInteractiveIds((mod?.interactive_ids as string[]) ?? [], (mod?.title as string) ?? unit.title);

  return (
    <div className="space-y-4">
      <PageTitle title={t("theory.subtitle")} subtitle={unit.title} />
      <LessonPager
        unitId={unitId}
        unitTitle={unit.title}
        objectives={((unitRow?.objectives as string[]) ?? []).filter(Boolean)}
        items={lesson}
        interactiveIds={interactive}
        moduleId={mod?.id as string | undefined}
        done={unit.theory_done}
      />
    </div>
  );
}
