"use client";

import { createContext, useContext, useState } from "react";
import { useRouter } from "next/navigation";
import { t } from "@/lib/i18n";
import { DEFECT_KEYS, PARAM_KEYS, PARAM_LABELS, getPath, setPath, type ResultValues } from "@/lib/results/types";
import { Alert, Button, Card, inputClass } from "@/components/ui";

interface Props {
  submissionId: string;
  initial: ResultValues;
  confidence: Record<string, number>;
  reviewFields: string[];
  imageUrls: string[];
  manual: boolean;
}

interface FormCtx {
  values: ResultValues;
  set: (path: string, value: unknown) => void;
  flagged: Set<string>;
}
const Ctx = createContext<FormCtx | null>(null);

/** A number field. Defined at module level (not inside ReviewForm) so typing never loses focus. */
function Num({ path, label }: { path: string; label: string }) {
  const { values, set, flagged } = useContext(Ctx)!;
  const v = getPath(values, path) as number | null;
  const bad = flagged.has(path);
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">
        {label}
        {bad ? <span className="ml-2 rounded bg-warn-soft px-1.5 text-xs text-warn">{t("review.check")}</span> : null}
      </span>
      <input
        inputMode="decimal"
        className={`${inputClass} ${bad ? "border-warn ring-2 ring-warn" : ""}`}
        value={v ?? ""}
        onChange={(e) => {
          const raw = e.target.value.replace(",", ".");
          set(path, raw === "" ? null : Number.isNaN(Number(raw)) ? v : Number(raw));
        }}
      />
    </label>
  );
}

/** A pass/fail (or flagged/clear) choice that can also be "not shown". */
function Tri({ path, label, yes, no }: { path: string; label: string; yes: string; no: string }) {
  const { values, set } = useContext(Ctx)!;
  const v = getPath(values, path) as boolean | null;
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <select className={inputClass} value={v === null ? "" : v ? "1" : "0"} onChange={(e) => set(path, e.target.value === "" ? null : e.target.value === "1")}>
        <option value="">{t("review.notShown")}</option>
        <option value="1">{yes}</option>
        <option value="0">{no}</option>
      </select>
    </label>
  );
}

/** Image beside the numbers. Fields the model was unsure about are highlighted. The student must confirm before anything is saved. */
export function ReviewForm({ submissionId, initial, confidence, reviewFields, imageUrls, manual }: Props) {
  const router = useRouter();
  const [values, setValues] = useState<ResultValues>(initial);
  const [zoom, setZoom] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const flagged = new Set(reviewFields);

  const set = (path: string, value: unknown) => {
    const next = structuredClone(values) as unknown as Record<string, unknown>;
    setPath(next, path, value);
    setValues(next as unknown as ResultValues);
  };

  async function confirm() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/submissions/${submissionId}/confirm`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ values }) });
    const json = await res.json();
    setBusy(false);
    if (!res.ok) return setError(json.error ?? t("error.generic"));
    router.replace(`/results/${submissionId}`);
    router.refresh();
  }

  return (
    <Ctx.Provider value={{ values, set, flagged }}>
    <div className="space-y-4">
      {!manual && reviewFields.length > 0 ? <Alert tone="warn">{t("review.someUnsure", { n: reviewFields.length })}</Alert> : null}
      {!manual && reviewFields.length === 0 ? <Alert tone="success">{t("review.allClear")}</Alert> : null}
      {manual ? <Alert tone="info">{t("review.manualIntro")}</Alert> : null}

      {imageUrls.length > 0 ? (
        <div className="sticky top-14 z-[5] -mx-4 border-b border-border bg-bg/95 px-4 py-2 backdrop-blur">
          <p className="mb-1 text-sm text-muted">{t("review.tapToZoom")}</p>
          <ul className="flex gap-2 overflow-x-auto">
            {imageUrls.map((u, i) => (
              <li key={u} className="shrink-0">
                <button onClick={() => setZoom(u)} aria-label={t("review.zoomImage", { n: i + 1 })}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={u} alt={t("upload.imageAlt", { n: i + 1 })} className="h-24 w-auto rounded-lg border border-border" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{t("review.score")}</h2>
        <div className="grid grid-cols-2 gap-3">
          <Num path="total_score" label={t("review.total")} />
          <Num path="summary.technique_score" label={t("review.technique")} />
          <Num path="pass_number" label={t("review.passNumber")} />
          <Num path="pass_total" label={t("review.passTotal")} />
          <Tri path="summary.settings_pass" label={t("review.settings")} yes={t("review.pass")} no={t("review.fail")} />
          <Tri path="summary.defects_pass" label={t("review.defects")} yes={t("review.pass")} no={t("review.fail")} />
          <Tri path="summary.bend_pass" label={t("review.bend")} yes={t("review.pass")} no={t("review.fail")} />
        </div>
      </Card>

      {PARAM_KEYS.map((k) => (
        <Card key={k} className="space-y-3">
          <h2 className="text-lg font-bold">{PARAM_LABELS[k]}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Num path={`technique.${k}.score`} label={t("review.paramScore")} />
            <Num path={`technique.${k}.average`} label={t("review.average")} />
            <Num path={`technique.${k}.min`} label={t("review.min")} />
            <Num path={`technique.${k}.max`} label={t("review.max")} />
          </div>
          <label className="flex min-h-11 items-center gap-3">
            <input type="checkbox" className="h-6 w-6" checked={values.technique[k].failed === true} onChange={(e) => set(`technique.${k}.failed`, e.target.checked)} />
            <span>{t("review.red")}</span>
          </label>
        </Card>
      ))}

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{t("review.amperage")}</h2>
        <div className="grid grid-cols-2 gap-3">
          <Num path="amperage.value" label={t("review.value")} />
          <Num path="amperage.score" label={t("review.paramScore")} />
        </div>
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-bold">{t("review.defectsTitle")}</h2>
        {DEFECT_KEYS.map((d) => (
          <div key={d} className="grid grid-cols-2 gap-3">
            <Tri path={`defects.${d}.flagged`} label={t(`review.defect.${d}`)} yes={t("review.flagged")} no={t("review.clear")} />
            <Num path={`defects.${d}.score`} label={t("review.paramScore")} />
          </div>
        ))}
      </Card>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      <Button className="w-full" onClick={confirm} disabled={busy}>
        {busy ? t("common.pleaseWait") : t("review.confirm")}
      </Button>
      <p className="text-center text-sm text-muted">{t("review.confirmNote")}</p>

      {zoom ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-auto bg-black/90 p-2" onClick={() => setZoom(null)} role="dialog" aria-modal="true" aria-label={t("review.zoomed")}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt={t("review.zoomed")} className="max-h-full max-w-full" />
          <button className="absolute right-3 top-3 min-h-11 rounded-xl bg-surface px-4 font-semibold">{t("common.close")}</button>
        </div>
      ) : null}
    </div>
    </Ctx.Provider>
  );
}
