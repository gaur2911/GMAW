import Link from "next/link";
import { getSession } from "@/lib/auth";
import { totalPoints } from "@/lib/gamification";
import { levelFor } from "@/lib/gamification/config";
import { t } from "@/lib/i18n";

/**
 * Level and points chip in the header. It loads on its own (the page streams in around it), so the
 * extra database read never delays the first paint of a screen.
 */
export async function HeaderPoints() {
  const s = await getSession();
  if (!s) return null;
  const points = await totalPoints(s.userId);
  const lvl = levelFor(points).current;
  return (
    <Link href="/profile" className="rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
      {t("header.level", { level: lvl.level, name: lvl.name })} · {t("header.points", { n: points })}
    </Link>
  );
}

export function HeaderPointsFallback() {
  return <span className="h-7 w-40 animate-pulse rounded-full bg-surface-2" aria-hidden="true" />;
}
