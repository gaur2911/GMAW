import Link from "next/link";
import { DIAGRAMS } from "@/lib/diagrams/catalog";
import { DiagramById } from "@/components/diagrams";
import { t } from "@/lib/i18n";

export const metadata = { title: "Diagram library" };

/**
 * A reference page with every built-in diagram. It holds no personal data and no course content,
 * so it is open to everyone (it is also handy for checking diagrams on a new device).
 */
export default function DiagramLibrary() {
  return (
    <main id="main" className="mx-auto max-w-3xl space-y-6 px-4 py-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("diagrams.title")}</h1>
        <Link href="/" className="font-semibold text-primary underline">
          {t("common.backHome")}
        </Link>
      </div>
      <p className="text-muted">{t("diagrams.intro")}</p>
      {DIAGRAMS.map((d) => (
        <section key={d.id} aria-labelledby={`h-${d.id}`} className="rounded-2xl border border-border bg-surface p-4">
          <h2 id={`h-${d.id}`} className="mb-2 text-lg font-semibold">
            {d.title}
          </h2>
          <DiagramById id={d.id} />
        </section>
      ))}
    </main>
  );
}
