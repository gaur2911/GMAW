import Link from "next/link";
import { t } from "@/lib/i18n";

export const metadata = { title: "Privacy" };

export default function PrivacyPage() {
  const items = ["privacy.p1", "privacy.p2", "privacy.p3", "privacy.p4", "privacy.p5", "privacy.p6"] as const;
  return (
    <main id="main" className="mx-auto max-w-2xl space-y-4 px-4 py-8">
      <h1 className="text-2xl font-bold">{t("privacy.title")}</h1>
      <ul className="list-disc space-y-3 pl-5">
        {items.map((k) => (
          <li key={k}>{t(k)}</li>
        ))}
      </ul>
      <p>{t("privacy.delete")}</p>
      <Link href="/" className="font-semibold text-primary underline">
        {t("common.backHome")}
      </Link>
    </main>
  );
}
