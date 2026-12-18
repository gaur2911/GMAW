import { notFound, redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { SURVEYS } from "@/lib/surveys/definitions";
import { pendingSurveys } from "@/lib/surveys/service";
import { SurveyForm } from "./SurveyForm";

export const dynamic = "force-dynamic";

export default async function SurveyPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const s = await requireStudent();
  const def = SURVEYS[key];
  if (!def) notFound();
  const pending = await pendingSurveys(s.userId);
  if (!pending.some((p) => p.key === key)) redirect("/home");
  return <SurveyForm def={def} />;
}
