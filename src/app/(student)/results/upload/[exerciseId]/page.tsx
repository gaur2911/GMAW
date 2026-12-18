import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { getCourse } from "@/lib/progress";
import { PageTitle } from "@/components/ui";
import { UploadClient } from "./UploadClient";

export const dynamic = "force-dynamic";

export default async function UploadPage({ params }: { params: Promise<{ exerciseId: string }> }) {
  const { exerciseId } = await params;
  const s = await requireStudent();
  const { data: ex } = await admin().from("exercises").select("id, title, unit_id").eq("id", exerciseId).maybeSingle();
  if (!ex) notFound();
  const course = await getCourse(s.userId);
  const unit = course?.allUnits.find((u) => u.id === ex.unit_id);
  if (!unit || unit.status === "locked") redirect("/learn");
  return (
    <div className="space-y-4">
      <PageTitle title={t("upload.title")} subtitle={ex.title as string} />
      <UploadClient exerciseId={exerciseId} />
    </div>
  );
}
