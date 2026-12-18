import { Suspense } from "react";
import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { StudentNav } from "@/components/StudentNav";
import { TutorWidget } from "@/components/TutorWidget";
import { PageViewLogger } from "@/components/PageViewLogger";
import { HeaderPoints, HeaderPointsFallback } from "@/components/HeaderPoints";

export const dynamic = "force-dynamic";

export default async function StudentLayout({ children }: { children: React.ReactNode }) {
  await requireStudent(); // one cached lookup, shared with the page
  return (
    <div className="min-h-dvh pb-28">
      <header className="sticky top-0 z-10 border-b border-border bg-surface/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <Link href="/home" className="text-lg font-bold">
            {t("app.short")}
          </Link>
          <Suspense fallback={<HeaderPointsFallback />}>
            <HeaderPoints />
          </Suspense>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-3xl px-4 py-5">
        {children}
      </main>
      <StudentNav />
      <TutorWidget />
      <PageViewLogger />
    </div>
  );
}
