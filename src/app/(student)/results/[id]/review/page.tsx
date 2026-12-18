import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { admin } from "@/lib/supabase/admin";
import { getSettings } from "@/lib/settings";
import { fieldsNeedingReview, normalizeValues, type ResultValues } from "@/lib/results/types";
import { Alert, PageTitle } from "@/components/ui";
import { toPublicUrl } from "@/lib/supabase/urls";
import { ReviewForm } from "./ReviewForm";

export const dynamic = "force-dynamic";

export default async function ReviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await requireStudent();
  const db = admin();
  const { data: sub } = await db.from("exercise_submissions").select("*").eq("id", id).eq("student_id", s.userId).maybeSingle();
  if (!sub) notFound();
  if (sub.status === "confirmed" || sub.status === "manual") redirect(`/results/${id}`);
  if (sub.status === "rejected") redirect("/results");
  if (sub.status === "processing") {
    return (
      <div className="space-y-4">
        <PageTitle title={t("review.title")} />
        <Alert tone="info">{t("review.processing")}</Alert>
      </div>
    );
  }

  const { data: res } = await db.from("extracted_results").select("*").eq("submission_id", id).maybeSingle();
  if (!res) notFound();
  const values = normalizeValues(res.final_values as ResultValues);
  const confidence = (res.confidence as Record<string, number>) ?? {};
  const settings = await getSettings();
  const reviewFields = res.source === "vision" ? fieldsNeedingReview(values, confidence, settings.extraction_confidence_threshold) : [];

  const { data: imgs } = await db.from("submission_images").select("storage_path, position").eq("submission_id", id).order("position");
  const paths = (imgs ?? []).map((i) => i.storage_path as string);
  const { data: signed } = paths.length ? await db.storage.from("submissions").createSignedUrls(paths, 3600) : { data: [] as { signedUrl: string }[] };
  const urls = (signed ?? []).map((x) => x.signedUrl).filter((x): x is string => !!x).map(toPublicUrl);

  return (
    <div className="space-y-4">
      <PageTitle title={t("review.title")} subtitle={res.source === "manual" ? t("review.manualSubtitle") : t("review.subtitle")} />
      <ReviewForm submissionId={id} initial={values} confidence={confidence} reviewFields={reviewFields} imageUrls={urls} manual={res.source === "manual"} />
    </div>
  );
}
