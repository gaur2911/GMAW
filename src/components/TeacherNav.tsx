"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";

const ITEMS = [
  { href: "/teacher/kb", key: "tnav.kb" },
  { href: "/teacher/course", key: "tnav.course" },
  { href: "/teacher/analytics", key: "tnav.analytics" },
  { href: "/teacher/students", key: "tnav.students" },
  { href: "/teacher/settings", key: "tnav.settings" },
] as const;

export function TeacherNav() {
  const pathname = usePathname();
  return (
    <nav aria-label={t("nav.main")} className="mx-auto max-w-6xl overflow-x-auto px-4">
      <ul className="flex gap-1 pb-2">
        {ITEMS.map((i) => {
          const active = pathname === i.href || pathname.startsWith(i.href + "/");
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-xl px-4 font-semibold ${active ? "bg-primary text-primary-fg" : "text-text hover:bg-surface-2"}`}
              >
                {t(i.key)}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
