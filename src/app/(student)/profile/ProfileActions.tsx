"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui";

/** Student preferences. Right now: opting in to the optional class board (shown only when the teacher turns it on). */
export function ProfileActions({ leaderboardEnabled, optedIn }: { leaderboardEnabled: boolean; optedIn: boolean }) {
  const router = useRouter();
  const [opt, setOpt] = useState(optedIn);

  async function toggle(v: boolean) {
    setOpt(v);
    await fetch("/api/profile", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ leaderboard_optin: v }) });
    router.refresh();
  }

  if (!leaderboardEnabled) return null;
  return (
    <Card className="space-y-2">
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={opt} onChange={(e) => toggle(e.target.checked)} />
        <span>
          <span className="font-medium">{t("profile.optin")}</span>
          <span className="block text-sm text-muted">{t("profile.optinHint")}</span>
        </span>
      </label>
    </Card>
  );
}
