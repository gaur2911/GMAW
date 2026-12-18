"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { t } from "@/lib/i18n";

const ITEMS = [
  { href: "/home", key: "nav.home" },
  { href: "/learn", key: "nav.learn" },
  { href: "/results", key: "nav.results" },
  { href: "/tutor", key: "nav.tutor" },
  { href: "/profile", key: "nav.profile" },
] as const;

/** Bottom navigation bar: five large targets that work one-handed on a phone. */
export function StudentNav() {
  const pathname = usePathname();
  return (
    <nav aria-label={t("nav.main")} className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {ITEMS.map((i) => {
          const active = pathname === i.href || pathname.startsWith(i.href + "/");
          return (
            <li key={i.href}>
              <Link
                href={i.href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-16 items-center justify-center px-1 text-center text-sm font-semibold ${active ? "text-primary" : "text-muted"}`}
              >
                <span className={`rounded-full px-3 py-1 ${active ? "bg-primary-soft" : ""}`}>{t(i.key)}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
