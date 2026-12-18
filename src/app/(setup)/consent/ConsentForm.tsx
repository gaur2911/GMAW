"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { Alert, Button, Card, Field, inputClass } from "@/components/ui";

export function ConsentForm() {
  const router = useRouter();
  const [agree, setAgree] = useState(false);
  const [year, setYear] = useState("");
  const [welding, setWelding] = useState("");
  const [arvr, setArvr] = useState("");
  const [gaming, setGaming] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [declined, setDeclined] = useState(false);
  const [busy, setBusy] = useState(false);

  async function send(agreed: boolean) {
    setError(null);
    if (agreed && (!agree || !year || !welding || !arvr || !gaming)) return setError(t("consent.incomplete"));
    setBusy(true);
    const res = await fetch("/api/consent", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        agreed,
        profile: agreed ? { year, welding_experience: welding, ar_vr_experience: arvr, gaming_hours: gaming } : undefined,
      }),
    });
    setBusy(false);
    if (!res.ok) return setError((await res.json()).error ?? t("error.generic"));
    if (!agreed) return setDeclined(true);
    router.replace("/home");
    router.refresh();
  }

  if (declined) return <Alert tone="info">{t("consent.declined")}</Alert>;

  return (
    <Card className="space-y-4">
      <h2 className="text-lg font-semibold">{t("consent.profileHeading")}</h2>
      <Field label={t("consent.year")} htmlFor="year">
        <select id="year" className={inputClass} value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">{t("common.choose")}</option>
          {["1", "2", "3", "4"].map((y) => (
            <option key={y} value={y}>
              {t("consent.yearN", { n: y })}
            </option>
          ))}
        </select>
      </Field>
      <Field label={t("consent.welding")} htmlFor="welding">
        <select id="welding" className={inputClass} value={welding} onChange={(e) => setWelding(e.target.value)}>
          <option value="">{t("common.choose")}</option>
          <option value="none">{t("consent.exp.none")}</option>
          <option value="some">{t("consent.exp.some")}</option>
          <option value="regular">{t("consent.exp.regular")}</option>
        </select>
      </Field>
      <Field label={t("consent.arvr")} htmlFor="arvr">
        <select id="arvr" className={inputClass} value={arvr} onChange={(e) => setArvr(e.target.value)}>
          <option value="">{t("common.choose")}</option>
          <option value="none">{t("consent.exp.none")}</option>
          <option value="some">{t("consent.exp.some")}</option>
          <option value="regular">{t("consent.exp.regular")}</option>
        </select>
      </Field>
      <Field label={t("consent.gaming")} htmlFor="gaming">
        <select id="gaming" className={inputClass} value={gaming} onChange={(e) => setGaming(e.target.value)}>
          <option value="">{t("common.choose")}</option>
          <option value="0">{t("consent.gaming.0")}</option>
          <option value="1-5">{t("consent.gaming.1-5")}</option>
          <option value="6-15">{t("consent.gaming.6-15")}</option>
          <option value="16+">{t("consent.gaming.16+")}</option>
        </select>
      </Field>
      <label className="flex items-start gap-3">
        <input type="checkbox" className="mt-1 h-6 w-6 shrink-0" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
        <span>{t("consent.agree")}</span>
      </label>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={() => send(true)} disabled={busy} className="flex-1">
          {t("consent.continue")}
        </Button>
        <Button variant="secondary" onClick={() => send(false)} disabled={busy} className="flex-1">
          {t("consent.decline")}
        </Button>
      </div>
    </Card>
  );
}
