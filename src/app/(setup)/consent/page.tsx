import { redirect } from "next/navigation";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { ConsentForm } from "./ConsentForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Study information and consent" };

export default async function ConsentPage() {
  const s = await requireStudent({ allowIncomplete: true });
  if (s.profile.must_change_password) redirect("/change-password");
  if (s.student.consented_at) redirect("/home");
  return (
    <main id="main" className="mx-auto max-w-2xl space-y-5 px-4 py-8">
      <h1 className="text-2xl font-bold">{t("consent.title")}</h1>
      <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
        <h2 className="text-lg font-semibold">{t("consent.studyHeading")}</h2>
        <p>{t("consent.study1")}</p>
        <p>{t("consent.study2")}</p>
        <h2 className="text-lg font-semibold">{t("consent.voluntaryHeading")}</h2>
        <p>{t("consent.voluntary")}</p>
        <h2 className="text-lg font-semibold">{t("consent.dataHeading")}</h2>
        <ul className="list-disc space-y-1 pl-5">
          <li>{t("consent.data1")}</li>
          <li>{t("consent.data2")}</li>
          <li>{t("consent.data3")}</li>
          <li>{t("consent.data4")}</li>
        </ul>
      </div>
      <ConsentForm />
    </main>
  );
}
