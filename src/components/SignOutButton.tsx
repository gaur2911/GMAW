"use client";

import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui";

export function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  return (
    <Button
      variant="secondary"
      className={className}
      onClick={async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        router.replace("/login");
        router.refresh();
      }}
    >
      {t("auth.signOut")}
    </Button>
  );
}
