import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonPager, type LessonItem } from "@/components/lesson/LessonPager";
import { buildCourseRows } from "@/lib/course/default/build";

export const metadata = { title: "Default course preview" };

/**
 * Development-only preview of one lesson of the default course, straight from the source files
 * (no database and no login). It is switched off in production builds.
 */
export default async function DefaultLessonPreview({ params }: { params: Promise<{ unit: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { unit } = await params;
  const rows = buildCourseRows();
  const mod = rows.modules.find((m) => m.units.some((u) => u.slug === unit));
  const u = mod?.units.find((x) => x.slug === unit);
  if (!mod || !u) notFound();

  const items: LessonItem[] = u.theory.map((t, i) => ({ id: `${u.slug}-${i}`, kind: t.kind, heading: t.heading, body_md: t.body_md, diagram_ids: t.diagram_ids, data: t.data }));
  return (
    <main id="main" className="mx-auto max-w-xl space-y-4 px-4 py-6">
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">{mod.title}</span>
        <Link href="/lesson-preview" className="font-semibold text-primary underline">
          Sample
        </Link>
      </div>
      <LessonPager unitTitle={u.title} objectives={u.objectives} items={items} interactiveIds={mod.interactive_ids} />
    </main>
  );
}
