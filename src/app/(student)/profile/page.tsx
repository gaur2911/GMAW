import Link from "next/link";
import { requireStudent } from "@/lib/auth";
import { t } from "@/lib/i18n";
import { getGameState } from "@/lib/gamification";
import { BADGES } from "@/lib/gamification/config";
import { getSettings } from "@/lib/settings";
import { Card, PageTitle, Pill, ProgressBar } from "@/components/ui";
import { ThemeToggle } from "@/components/ThemeToggle";
import { SignOutButton } from "@/components/SignOutButton";
import { ChangePasswordForm } from "@/app/(setup)/change-password/ChangePasswordForm";
import { ProfileActions } from "./ProfileActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "Profile" };

export default async function ProfilePage() {
  const s = await requireStudent();
  const [game, settings] = await Promise.all([getGameState(s.userId), getSettings()]);
  const earned = new Map(game.badges.map((b) => [b.key, b]));

  return (
    <div className="space-y-5">
      <PageTitle title={s.student.full_name} subtitle={t("profile.roll", { roll: s.student.roll_number })} />

      <Card className="space-y-2">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-sm text-muted">{t("profile.level")}</p>
            <p className="text-2xl font-bold">
              {game.level}. {game.levelName}
            </p>
          </div>
          <p className="text-3xl font-bold text-primary">{game.points}</p>
        </div>
        <ProgressBar percent={game.levelProgressPercent} label={t("home.levelProgress")} />
        <p className="text-sm text-muted">{t("profile.pointsNote")}</p>
        <Pill tone="primary">{t("home.streak", { n: game.streak })}</Pill>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("profile.badges", { n: game.badges.length, total: BADGES.length })}</h2>
        <ul className="grid gap-2 sm:grid-cols-2">
          {BADGES.map((b) => {
            const got = earned.get(b.key);
            return (
              <li key={b.key} className={`rounded-xl border-2 p-3 ${got ? "border-success bg-success-soft" : "border-border bg-surface-2 opacity-80"}`}>
                <p className="font-semibold">{b.name}</p>
                <p className="text-sm text-muted">{b.description}</p>
                <p className="mt-1 text-xs font-medium">{got ? t("profile.earned", { date: new Date(got.awarded_at).toLocaleDateString("en-IN") }) : t("profile.locked")}</p>
              </li>
            );
          })}
        </ul>
      </Card>

      <ProfileActions leaderboardEnabled={settings.leaderboard_enabled} optedIn={s.student.profile_data?.leaderboard_optin === true} />

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("profile.password")}</h2>
        <ChangePasswordForm redirectTo="/profile" />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold">{t("profile.display")}</h2>
        <ThemeToggle />
        <Link href="/privacy" className="block font-semibold text-primary underline">
          {t("nav.privacy")}
        </Link>
        <SignOutButton className="w-full" />
      </Card>
    </div>
  );
}
