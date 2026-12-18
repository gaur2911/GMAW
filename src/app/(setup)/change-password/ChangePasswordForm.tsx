"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { Alert, Button, Card, Field, inputClass } from "@/components/ui";

export function ChangePasswordForm({ redirectTo = "/consent" }: { redirectTo?: string }) {
  const router = useRouter();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError(t("password.tooShort"));
    if (pw !== pw2) return setError(t("password.mismatch"));
    setBusy(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pw }),
    });
    setBusy(false);
    if (!res.ok) return setError((await res.json()).error ?? t("error.generic"));
    setDone(true);
    setPw("");
    setPw2("");
    router.replace(redirectTo);
    router.refresh();
  }

  return (
    <Card>
      <form onSubmit={submit} className="space-y-4">
        <Field label={t("password.new")} htmlFor="pw" hint={t("password.hint")}>
          <input id="pw" type="password" className={inputClass} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required />
        </Field>
        <Field label={t("password.repeat")} htmlFor="pw2">
          <input id="pw2" type="password" className={inputClass} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
        </Field>
        {error ? <Alert tone="danger">{error}</Alert> : null}
        {done ? <Alert tone="success">{t("password.saved")}</Alert> : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? t("common.pleaseWait") : t("password.save")}
        </Button>
      </form>
    </Card>
  );
}
