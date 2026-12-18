"use client";

import { useState } from "react";
import { Fig, METAL, Txt } from "./Fig";
import { DEFAULTS, beadLook, explain, type ExplorerInput } from "./explorer-rules";
import { t } from "@/lib/i18n";

const SLIDERS: { key: keyof ExplorerInput; label: string }[] = [
  { key: "voltage", label: "explorer.voltage" },
  { key: "wireSpeed", label: "explorer.wireSpeed" },
  { key: "gasFlow", label: "explorer.gasFlow" },
  { key: "travelSpeed", label: "explorer.travelSpeed" },
  { key: "ctwd", label: "explorer.ctwd" },
];

/** Sliders that change a simple bead picture and a plain-language message. A teaching aid only. */
export function ParameterExplorer() {
  const [v, setV] = useState<ExplorerInput>(DEFAULTS);
  const look = beadLook(v);
  const messages = explain(v);

  const cx = 150;
  const surface = 96;
  const halfW = 22 + look.width * 52;
  const h = 6 + look.height * 34;
  const depth = 6 + look.penetration * 38;

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">{t("explorer.disclaimer")}</p>
      <div className="mx-auto max-w-md">
      <Fig
        id="d-explorer"
        title="Parameter explorer bead picture"
        desc="A cross-section of a weld bead that changes shape as the sliders move. A wider bead, taller bead, deeper penetration, spatter dots and pores show the effect of the chosen settings."
        viewBox="0 0 300 170"
      >
        <rect x="10" y={surface} width="280" height="60" className={METAL} strokeWidth="2" />
        <path d={`M${cx - depth * 0.0 - halfW},${surface} Q${cx},${surface + depth * 2} ${cx + halfW},${surface} Z`} className="fill-primary stroke-current" strokeWidth="1.5" opacity="0.65" />
        <path d={`M${cx - halfW},${surface} Q${cx},${surface - h * 2} ${cx + halfW},${surface} Z`} className="fill-primary stroke-current" strokeWidth="2" />
        {look.undercut ? (
          <>
            <path d={`M${cx - halfW - 8},${surface} q4,7 8,0`} className="stroke-current" fill="none" strokeWidth="2" />
            <path d={`M${cx + halfW},${surface} q4,7 8,0`} className="stroke-current" fill="none" strokeWidth="2" />
          </>
        ) : null}
        {Array.from({ length: look.spatter }).map((_, i) => (
          <circle key={`s${i}`} cx={cx + (i % 2 ? 1 : -1) * (halfW + 12 + i * 9)} cy={surface - 4 - (i % 2) * 5} r="2.8" className="fill-current" />
        ))}
        {Array.from({ length: look.pores }).map((_, i) => (
          <circle key={`p${i}`} cx={cx - 14 + i * 14} cy={surface - h * 0.7} r="3" className="fill-bg stroke-current" strokeWidth="1" />
        ))}
        <Txt x={150} y={158} anchor="middle" size={11}>
          {look.uneven ? "Bead shape: uneven" : "Bead shape: even"}
        </Txt>
      </Fig>
      </div>

      <div className="space-y-3">
        {SLIDERS.map((s) => (
          <div key={s.key}>
            <label htmlFor={`ex-${s.key}`} className="flex justify-between text-base font-medium">
              <span>{t(s.label)}</span>
              <span className="text-muted">{["", t("explorer.low"), "", t("explorer.mid"), "", t("explorer.high")][v[s.key]] || v[s.key]}</span>
            </label>
            <input
              id={`ex-${s.key}`}
              type="range"
              min={1}
              max={5}
              step={1}
              value={v[s.key]}
              onChange={(e) => setV({ ...v, [s.key]: Number(e.target.value) })}
              className="h-11 w-full accent-[var(--primary)]"
            />
          </div>
        ))}
        <button onClick={() => setV(DEFAULTS)} className="min-h-11 rounded-xl border border-border px-4 font-medium hover:bg-surface-2">
          {t("explorer.reset")}
        </button>
      </div>

      <ul className="list-disc space-y-1 pl-5" aria-live="polite">
        {messages.map((m) => (
          <li key={m}>{m}</li>
        ))}
      </ul>
    </div>
  );
}
