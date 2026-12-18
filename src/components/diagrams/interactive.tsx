"use client";

import { useState, type KeyboardEvent, type ReactNode } from "react";
import { Fig, Txt, METAL, WELD } from "./Fig";
import { ControlPanelDiagram, CONTROL_PANEL_PARTS } from "./static";
import { t } from "@/lib/i18n";

/**
 * Interactive teaching diagrams: tap, slide or choose. Each course module is given one or two of
 * these (see lib/diagrams/catalog.ts). They are TEACHING AIDS: general guidance only. The exercise
 * targets and the machine's own screen decide what is expected.
 */

function Aid() {
  return <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">{t("interactive.aid")}</p>;
}

function Detail({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div aria-live="polite" className="rounded-xl border border-border bg-surface-2 p-3">
      <p className="font-semibold">{title}</p>
      <div className="mt-1 space-y-1 text-[0.95rem] leading-relaxed">{children}</div>
    </div>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-11 rounded-xl border-2 px-3 text-base font-semibold ${active ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface hover:bg-surface-2"}`}
    >
      {children}
    </button>
  );
}

/** A numbered tap target inside an SVG, with a large invisible hit area for thumbs. */
function Hot({ x, y, n, label, active, onSelect }: { x: number; y: number; n: number; label: string; active: boolean; onSelect: (n: number) => void }) {
  const key = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onSelect(n);
    }
  };
  return (
    <g role="button" tabIndex={0} aria-label={label} aria-pressed={active} style={{ cursor: "pointer" }} onClick={() => onSelect(n)} onKeyDown={key}>
      <circle cx={x} cy={y} r={16} className="fill-transparent stroke-none" />
      <circle cx={x} cy={y} r={active ? 11.5 : 9.5} className={active ? "fill-text stroke-none" : "fill-primary stroke-none"} />
      <Txt x={x} y={y + 4} anchor="middle" size={10.5} bold className={active ? "text-bg" : "text-primary-fg"}>
        {n}
      </Txt>
    </g>
  );
}

// ---------------------------------------------------------------------------------------------
// 1. Control panel explorer
// ---------------------------------------------------------------------------------------------
const PANEL_NAMES: Record<number, string> = {
  1: "Voltage",
  2: "Polarity",
  3: "Amperage or wire speed: adjust",
  4: "Amperage or wire speed: select",
  5: "Trigger mode (2T or 4T)",
  6: "Shielding gas flow",
  7: "Navigation buttons",
  8: "OK",
  9: "Cancel",
  10: "AR button",
  12: "System settings",
  13: "On/Off",
  14: "Helmet light",
  15: "Helmet volume",
  16: "Zoom",
};

export function ControlPanelExplorer() {
  const [sel, setSel] = useState<number | null>(null);
  const part = CONTROL_PANEL_PARTS.find((p) => p.n === sel);
  return (
    <div className="space-y-3">
      <Aid />
      <ControlPanelDiagram selected={sel} onSelect={setSel} showList={false} />
      <Detail title={sel ? `${sel}. ${PANEL_NAMES[sel]}` : t("interactive.tapPart")}>
        <p>{part ? part.label : t("interactive.panelHint")}</p>
      </Detail>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 2. Analysis screen explorer (wording follows the machine manual)
// ---------------------------------------------------------------------------------------------
const ANALYSIS_INFO: Record<number, { title: string; text: string }> = {
  1: { title: "Pass, WPS, Replay and AR", text: "Pass: if the exercise has more than one pass, pick each one here to see how it was executed. WPS: review the welding specification. Replay: watch the video of the bead being made. AR: switch between the graph view and the 3D view." },
  2: { title: "Total score", text: "The total score is the average of the scores of all the values. If you reach the pass score you see a green check; if not, your score appears in red." },
  3: { title: "Technique", text: "The average of the scores of the technique parameters (for GMAW: work angle, travel angle, arc length, travel speed and aim)." },
  4: { title: "Settings", text: "Looks at the voltage, amperage, wire speed and gas that were selected on the equipment for the weld bead." },
  5: { title: "Defects", text: "Shows whether defects have potentially occurred in the weld bead." },
  6: { title: "Bend test", text: "Shows whether the bend test was passed or failed." },
  7: { title: "Parameter values and ranges", text: "Each technical parameter shows its average value. The average must fit between the two range values." },
  8: { title: "Progress graphs", text: "A graph for each technical parameter along the weld. Use the navigation buttons to scroll through it from start to finish." },
  9: { title: "Scores per parameter", text: "A numerical score for how well you did on each parameter of the weld bead." },
};

export function AnalysisScreenExplorer() {
  const [sel, setSel] = useState<number | null>(null);
  const info = sel ? ANALYSIS_INFO[sel] : null;
  const rows = ["Work angle", "Travel angle", "Arc length", "Travel speed", "Aim"];
  const scoreRows: [string, string, number][] = [
    ["Technique", "91", 3],
    ["Settings", "ok", 4],
    ["Defects", "ok", 5],
    ["Bend test", "ok", 6],
  ];
  const hl = (n: number) => (sel === n ? "stroke-text" : "stroke-current");
  return (
    <div className="space-y-3">
      <Aid />
      <Fig
        id="d-analysis"
        title="Analysis screen of the AT Weldsim, schematic"
        desc="A simplified Analysis screen. A top bar has the pass selector, WPS, Replay and AR. On the left is the total score with Technique, Settings, Defects and Bend test. On the right are the parameter values with ranges and scores, and below them a progress graph for each parameter. Numbered tap targets explain each area."
        viewBox="0 0 360 232"
      >
        <rect x="4" y="4" width="352" height="224" rx="10" className="fill-surface-2 stroke-current" strokeWidth="2" />
        {["Pass 1 of 1", "WPS", "Replay", "AR"].map((l, i) => (
          <g key={l}>
            <rect x={12 + [0, 72, 108, 160][i]} y="12" width={[64, 32, 46, 28][i]} height="20" rx="10" className="fill-surface stroke-current" strokeWidth="1" />
            <Txt x={12 + [0, 72, 108, 160][i] + [32, 16, 23, 14][i]} y={26} anchor="middle" size={8}>{l}</Txt>
          </g>
        ))}
        <Hot x={204} y={22} n={1} label="Pass, WPS, Replay and AR" active={sel === 1} onSelect={setSel} />
        {/* score panel */}
        <rect x="12" y="40" width="108" height="180" rx="8" className={`fill-surface ${hl(2)}`} strokeWidth="1" />
        <Txt x={20} y={58} size={9}>Score</Txt>
        <Txt x={66} y={96} anchor="middle" size={30} bold>88</Txt>
        <Hot x={106} y={52} n={2} label="Total score" active={sel === 2} onSelect={setSel} />
        {scoreRows.map(([l, v, n], i) => (
          <g key={l}>
            <line x1="18" y1={114 + i * 24} x2="114" y2={114 + i * 24} className="stroke-current" strokeWidth="0.5" opacity="0.4" />
            <Txt x={20} y={130 + i * 24} size={8.5}>{l}</Txt>
            <Txt x={78} y={130 + i * 24} size={8.5} bold>{v}</Txt>
            <Hot x={104} y={125 + i * 24} n={n} label={l} active={sel === n} onSelect={setSel} />
          </g>
        ))}
        {/* parameter table */}
        <rect x="128" y="40" width="224" height="92" rx="8" className={`fill-surface ${hl(7)}`} strokeWidth="1" />
        {rows.map((r, i) => (
          <g key={r}>
            <Txt x={136} y={62 + i * 16} size={8}>{r}</Txt>
            <line x1="196" y1={59 + i * 16} x2="286" y2={59 + i * 16} className="stroke-current" strokeWidth="2" opacity="0.35" />
            <rect x={218 + (i % 3) * 8} y={55 + i * 16} width="6" height="8" className="fill-primary" />
            <Txt x={340} y={62 + i * 16} anchor="end" size={8} bold>{[90, 84, 79, 92, 95][i]}</Txt>
          </g>
        ))}
        <Hot x={302} y={52} n={7} label="Parameter values and ranges" active={sel === 7} onSelect={setSel} />
        <Hot x={340} y={50} n={9} label="Scores per parameter" active={sel === 9} onSelect={setSel} />
        {/* graphs */}
        <rect x="128" y="140" width="224" height="80" rx="8" className={`fill-surface ${hl(8)}`} strokeWidth="1" />
        {rows.map((r, i) => (
          <polyline key={r} points={`136,${158 + i * 12} 170,${154 + i * 12} 204,${160 + i * 12} 238,${156 + i * 12} 272,${159 + i * 12} 306,${155 + i * 12}`} className="fill-none stroke-primary" strokeWidth="1.4" />
        ))}
        <Hot x={340} y={152} n={8} label="Progress graphs" active={sel === 8} onSelect={setSel} />
      </Fig>
      <p className="text-xs text-muted">{t("interactive.sampleValues")}</p>
      <Detail title={info ? `${sel}. ${info.title}` : t("interactive.tapPart")}>
        <p>{info ? info.text : t("interactive.analysisHint")}</p>
      </Detail>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 3. GMAW process explorer
// ---------------------------------------------------------------------------------------------
const PROCESS_INFO: Record<number, { title: string; text: string }> = {
  1: { title: "Power source", text: "Supplies the electrical power for the arc. Voltage and wire feed speed (or amperage) are set here. On the AT Weldsim you set them on the control panel before the weld." },
  2: { title: "Wire feeder", text: "Pushes the continuous wire electrode through the cable to the torch at the set wire feed speed. The wire is both the electrode and the filler metal." },
  3: { title: "Shielding gas supply", text: "A gas cylinder supplies the shielding gas through a hose. The flow is adjusted before welding." },
  4: { title: "Torch (gun)", text: "Carries the wire, the welding current and the shielding gas to the weld. Pulling the trigger starts the wire feed and the gas." },
  5: { title: "Shielding gas", text: "Flows from the nozzle around the arc and the weld pool. It protects the molten metal from the air, so weak coverage can lead to defects such as porosity." },
  6: { title: "Arc and weld pool", text: "The wire melts in the arc and joins with the base metal to form a weld pool. The pool freezes behind the torch as the weld bead." },
  7: { title: "Work clamp", text: "Connects the workpiece back to the power source, which completes the electrical circuit." },
};

export function GmawProcessExplorer() {
  const [sel, setSel] = useState<number | null>(null);
  const info = sel ? PROCESS_INFO[sel] : null;
  const on = (n: number) => (sel === n ? "fill-primary-soft" : "fill-surface");
  return (
    <div className="space-y-3">
      <Aid />
      <Fig
        id="d-process"
        title="GMAW process schematic"
        desc="A simplified GMAW set-up: a power source and wire feeder on the left, a gas cylinder, a torch carrying wire and gas to the workpiece, the arc and weld pool, and a work clamp that returns the current to the power source. Numbered tap targets explain each part."
        viewBox="0 0 360 236"
      >
        <rect x="8" y="58" width="74" height="64" rx="6" className={`${on(1)} stroke-current`} strokeWidth="1.6" />
        <Txt x={45} y={94} anchor="middle" size={8.5} bold>Power source</Txt>
        <rect x="104" y="36" width="64" height="50" rx="6" className={`${on(2)} stroke-current`} strokeWidth="1.6" />
        <Txt x={136} y={64} anchor="middle" size={8.5} bold>Wire feeder</Txt>
        <rect x="22" y="152" width="30" height="64" rx="12" className={`${on(3)} stroke-current`} strokeWidth="1.6" />
        <Txt x={37} y={188} anchor="middle" size={8} bold>Gas</Txt>
        <line x1="82" y1="82" x2="104" y2="66" className="stroke-current" strokeWidth="2" />
        <path d="M52,172 C 90,172 120,120 136,86" className="fill-none stroke-current" strokeWidth="1.4" strokeDasharray="4 3" />
        <path d="M168,60 C 210,60 220,86 244,100" className="fill-none stroke-current" strokeWidth="2.2" />
        <Txt x={196} y={50} size={7.5}>wire, current, gas</Txt>
        {/* torch */}
        <line x1="244" y1="100" x2="278" y2="156" className="stroke-primary" strokeWidth="9" strokeLinecap="round" />
        <line x1="278" y1="156" x2="284" y2="166" className="stroke-current" strokeWidth="3" />
        {/* gas cloud, arc, plate */}
        <ellipse cx="284" cy="172" rx="34" ry="22" className="fill-info-soft stroke-info" strokeDasharray="3 3" strokeWidth="1.2" opacity="0.8" />
        <path d="M270,184 q14,-14 28,0 z" className={WELD} strokeWidth="1" />
        <rect x="190" y="184" width="168" height="16" className={METAL} strokeWidth="1.6" />
        <rect x="340" y="170" width="14" height="28" rx="2" className={`${on(7)} stroke-current`} strokeWidth="1.6" />
        <path d="M45,122 L45,224 L347,224 L347,198" className="fill-none stroke-current" strokeWidth="1.6" strokeDasharray="5 3" />
        <Txt x={190} y={218} size={7.5}>work cable (returns the current)</Txt>
        <Hot x={45} y={70} n={1} label="Power source" active={sel === 1} onSelect={setSel} />
        <Hot x={136} y={46} n={2} label="Wire feeder" active={sel === 2} onSelect={setSel} />
        <Hot x={37} y={160} n={3} label="Shielding gas supply" active={sel === 3} onSelect={setSel} />
        <Hot x={252} y={86} n={4} label="Torch" active={sel === 4} onSelect={setSel} />
        <Hot x={322} y={156} n={5} label="Shielding gas" active={sel === 5} onSelect={setSel} />
        <Hot x={284} y={190} n={6} label="Arc and weld pool" active={sel === 6} onSelect={setSel} />
        <Hot x={346} y={160} n={7} label="Work clamp" active={sel === 7} onSelect={setSel} />
      </Fig>
      <Detail title={info ? `${sel}. ${info.title}` : t("interactive.tapPart")}>
        <p>{info ? info.text : t("interactive.processHint")}</p>
      </Detail>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 4. Metal transfer explorer
// ---------------------------------------------------------------------------------------------
type Mode = "short" | "globular" | "spray" | "pulsed";
const MODES: { id: Mode; name: string; heat: string; spatter: string; use: string; text: string }[] = [
  { id: "short", name: "Short-circuit", heat: "Lower", spatter: "Can be more", use: "Thin material, all positions", text: "The wire tip touches the weld pool again and again. Each contact briefly shorts the arc, then the arc re-forms. The heat input is lower, so the pool stays small and easy to control." },
  { id: "globular", name: "Globular", heat: "Medium", spatter: "High", use: "Mostly flat position", text: "Large drops of molten wire grow at the tip and fall into the pool by gravity, often unevenly. It is usually the least stable mode and is often avoided." },
  { id: "spray", name: "Spray", heat: "High", spatter: "Low", use: "Thicker material, flat and horizontal", text: "A steady stream of very fine droplets crosses the arc. It gives a smooth arc, deep penetration and little spatter, but the pool is large and hot. It needs a suitable shielding gas." },
  { id: "pulsed", name: "Pulsed spray", heat: "Controlled", spatter: "Low", use: "Wide range, more positions", text: "The machine pulses the current between a low and a high level and releases about one droplet per pulse. It keeps spray-like transfer with a lower average heat. It needs a machine that can pulse." },
];

export function TransferModeExplorer() {
  const [mode, setMode] = useState<Mode>("short");
  const m = MODES.find((x) => x.id === mode)!;
  return (
    <div className="space-y-3">
      <Aid />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("interactive.chooseMode")}>
        {MODES.map((x) => (
          <Chip key={x.id} active={mode === x.id} onClick={() => setMode(x.id)}>
            {x.name}
          </Chip>
        ))}
      </div>
      <div className="mx-auto max-w-sm">
        <Fig id="d-transfer-x" title={`${m.name} transfer`} desc={`Animated sketch of ${m.name} metal transfer from the wire to the weld pool.`} viewBox="0 0 220 170">
          <rect x="10" y="140" width="200" height="16" className={METAL} strokeWidth="1.6" />
          <rect x="95" y="6" width="30" height="22" className="fill-surface stroke-current" strokeWidth="1.5" />
          {mode === "short" ? (
            <g className="gm-dip">
              <line x1="110" y1="28" x2="110" y2="112" className="stroke-current" strokeWidth="3" />
            </g>
          ) : (
            <line x1="110" y1="28" x2={110} y2={mode === "globular" ? 80 : 100} className="stroke-current" strokeWidth="3" />
          )}
          <path d="M80,140 q30,-20 60,0 z" className={WELD} strokeWidth="1" />
          {mode === "globular" ? <circle cx="110" cy="92" r="11" className="gm-fall fill-primary stroke-current" strokeWidth="1" /> : null}
          {mode === "spray" || mode === "pulsed"
            ? [0, 1, 2, 3].map((i) => (
                <circle key={i} cx="110" cy={mode === "spray" ? 102 : 100} r={mode === "spray" ? 2.4 : 4} className="gm-stream fill-primary" style={{ animationDelay: `${i * (mode === "spray" ? 0.12 : 0.35)}s`, animationDuration: mode === "spray" ? "0.5s" : "1.4s" }} />
              ))
            : null}
          {mode === "pulsed" ? <polyline points="14,30 30,30 30,12 44,12 44,30 62,30 62,12 76,12 76,30" className="fill-none stroke-info" strokeWidth="1.6" /> : null}
          {mode === "pulsed" ? <Txt x={14} y={46} size={7}>current pulses</Txt> : null}
        </Fig>
      </div>
      <Detail title={m.name}>
        <p>{m.text}</p>
      </Detail>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[22rem] text-left text-sm">
          <thead>
            <tr className="border-b border-border text-muted">
              <th className="py-1.5 pr-2">{t("interactive.mode")}</th>
              <th className="py-1.5 pr-2">{t("interactive.heat")}</th>
              <th className="py-1.5 pr-2">{t("interactive.spatter")}</th>
              <th className="py-1.5">{t("interactive.typicalUse")}</th>
            </tr>
          </thead>
          <tbody>
            {MODES.map((x) => (
              <tr key={x.id} className={`border-b border-border ${x.id === mode ? "bg-primary-soft font-semibold" : ""}`}>
                <td className="py-1.5 pr-2">{x.name}</td>
                <td className="py-1.5 pr-2">{x.heat}</td>
                <td className="py-1.5 pr-2">{x.spatter}</td>
                <td className="py-1.5">{x.use}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 5. Torch angle explorer
// ---------------------------------------------------------------------------------------------
export function TorchAngleExplorer() {
  const [joint, setJoint] = useState<"groove" | "fillet">("groove");
  const [work, setWork] = useState(0);
  const [travel, setTravel] = useState(0);
  const L = 78;
  const rad = (d: number) => (d * Math.PI) / 180;
  const sideEnd = [100 + L * Math.sin(rad(travel)), 112 - L * Math.cos(rad(travel))];
  const base = joint === "fillet" ? 45 : 0;
  const ang = base + work;
  const endEnd = [100 + L * Math.sin(rad(ang)), 112 - L * Math.cos(rad(ang))];

  const travelText =
    Math.abs(travel) <= 3
      ? "Neutral: the torch is square to the weld line."
      : travel > 0
        ? "Push (forehand): the torch points the way you travel. The bead tends to be flatter and wider with less penetration, and the weld pool is easy to see."
        : "Drag (backhand): the torch points back at the finished weld. The bead tends to be narrower and more raised with deeper penetration.";
  const workText =
    Math.abs(work) <= 3
      ? joint === "groove"
        ? "Centered: the torch splits the groove evenly between the two plates."
        : "Centered: the torch aims at the corner and splits the heat between the two plates."
      : joint === "groove"
        ? `Tilted toward the ${work > 0 ? "right" : "left"} plate: more heat goes into that plate and the other side can be missed.`
        : work > 0
          ? "Tilted toward the flat (horizontal) plate: more heat goes into it, and the upright plate can be under-filled."
          : "Tilted toward the upright plate: more heat goes into it, and the flat plate can be under-filled.";

  return (
    <div className="space-y-3">
      <Aid />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("interactive.chooseJoint")}>
        <Chip active={joint === "groove"} onClick={() => setJoint("groove")}>Groove joint</Chip>
        <Chip active={joint === "fillet"} onClick={() => setJoint("fillet")}>Fillet joint</Chip>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="mx-auto w-full max-w-[18rem]">
          <Fig id="d-torch-end" title="Work angle, end view" desc={`End view of a ${joint} joint with the torch tilted ${work} degrees from its centered position.`} viewBox="0 0 200 150">
            {joint === "groove" ? (
              <>
                <path d="M14,112 L88,112 L96,128 L14,128 Z" className={METAL} strokeWidth="1.6" />
                <path d="M186,112 L112,112 L104,128 L186,128 Z" className={METAL} strokeWidth="1.6" />
              </>
            ) : (
              <>
                <rect x="14" y="112" width="172" height="14" className={METAL} strokeWidth="1.6" />
                <rect x="94" y="40" width="12" height="72" className={METAL} strokeWidth="1.6" />
              </>
            )}
            <line x1="100" y1="112" x2={100 + L * Math.sin(rad(base))} y2={112 - L * Math.cos(rad(base))} className="stroke-current" strokeDasharray="4 3" strokeWidth="1.2" />
            <line x1="100" y1="112" x2={endEnd[0]} y2={endEnd[1]} className="stroke-primary" strokeWidth="8" strokeLinecap="round" />
            <Txt x={100} y={146} anchor="middle" size={9} bold>Work angle: {work > 0 ? "+" : ""}{work} deg</Txt>
          </Fig>
          <label htmlFor="ta-work" className="mt-1 block text-sm font-medium">{t("interactive.workAngle")}</label>
          <input id="ta-work" type="range" min={-30} max={30} step={1} value={work} onChange={(e) => setWork(Number(e.target.value))} className="h-11 w-full accent-[var(--primary)]" />
        </div>
        <div className="mx-auto w-full max-w-[18rem]">
          <Fig id="d-torch-side" title="Travel angle, side view" desc={`Side view with the torch tilted ${travel} degrees along the direction of travel.`} viewBox="0 0 200 150">
            <rect x="14" y="112" width="172" height="14" className={METAL} strokeWidth="1.6" />
            <line x1="100" y1="112" x2="100" y2={112 - L} className="stroke-current" strokeDasharray="4 3" strokeWidth="1.2" />
            <line x1="100" y1="112" x2={sideEnd[0]} y2={sideEnd[1]} className="stroke-primary" strokeWidth="8" strokeLinecap="round" />
            <line x1="20" y1="22" x2="66" y2="22" className="stroke-current" strokeWidth="2" />
            <path d="M66,22 l-7,-4 v8 z" className="fill-current" />
            <Txt x={20} y={14} size={8}>travel direction</Txt>
            <Txt x={100} y={146} anchor="middle" size={9} bold>Travel angle: {travel > 0 ? "+" : ""}{travel} deg</Txt>
          </Fig>
          <label htmlFor="ta-travel" className="mt-1 block text-sm font-medium">{t("interactive.travelAngle")}</label>
          <input id="ta-travel" type="range" min={-30} max={30} step={1} value={travel} onChange={(e) => setTravel(Number(e.target.value))} className="h-11 w-full accent-[var(--primary)]" />
        </div>
      </div>
      <Detail title={t("interactive.whatItMeans")}>
        <p>{workText}</p>
        <p>{travelText}</p>
        <p className="text-sm text-muted">{t("interactive.anglesNote")}</p>
      </Detail>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 7. Defect diagnoser
// ---------------------------------------------------------------------------------------------
type Defect = "porosity" | "spatter" | "undercut" | "fusion" | "inclusion";
const DEFECTS: { id: Defect; name: string; look: string; causes: string[]; check: string[] }[] = [
  { id: "porosity", name: "Porosity", look: "Small round holes in or on the bead.", causes: ["Weak shielding gas coverage: flow too low, flow so high it causes turbulence, a draught, or a blocked nozzle", "Dirty, rusty or oily base metal", "Contact tip to work distance too long", "Travelling too fast so the pool is exposed"], check: ["Gas flow setting and nozzle", "Draughts near the joint", "Clean joint", "Contact tip to work distance"] },
  { id: "spatter", name: "Spatter", look: "Small metal balls thrown beside the bead.", causes: ["Voltage and wire speed out of balance (arc too long or too short)", "Contact tip to work distance too long", "Unsuitable shielding gas", "Steep torch angle"], check: ["Arc length and voltage against wire speed", "Contact tip to work distance", "Torch angles"] },
  { id: "undercut", name: "Undercut", look: "A groove melted into the plate at the edge of the bead.", causes: ["Travelling too fast", "Voltage too high", "Torch angle too steep or pointed too far at one plate", "Not pausing at the edges"], check: ["Travel speed", "Torch aim and angles", "Voltage setting"] },
  { id: "fusion", name: "Lack of fusion", look: "Weld metal that has not joined the side of the joint or the previous pass.", causes: ["Travelling too fast or too much heat lost", "Current too low for the joint", "Torch aimed away from the joint wall", "Weld pool running ahead of the arc"], check: ["Aim at the joint wall or root", "Travel speed", "Wire speed and voltage"] },
  { id: "inclusion", name: "Inclusion", look: "Dark non-metal pieces trapped inside the weld.", causes: ["Slag or oxide left from an earlier pass or the plate surface", "Poor cleaning between passes", "Torch angle that lets the pool roll over debris"], check: ["Clean between passes", "Surface condition before welding", "Travel angle"] },
];

function DefectSketch({ kind }: { kind: Defect }) {
  return (
    <Fig id={`d-defect-${kind}`} title={`${kind} sketch`} desc={`Simple sketch of the ${kind} defect.`} viewBox="0 0 200 110">
      {kind === "porosity" || kind === "spatter" || kind === "undercut" ? (
        <>
          <rect x="20" y="64" width="160" height="16" className={METAL} strokeWidth="1.6" />
          <path d="M50,64 q50,-34 100,0 z" className={WELD} strokeWidth="1.4" />
          {kind === "porosity" ? [[78, 54, 4], [100, 48, 5], [122, 55, 4], [136, 60, 3]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="fill-bg stroke-current" strokeWidth="1" />) : null}
          {kind === "spatter" ? [[30, 58], [170, 56], [24, 48], [162, 46], [176, 61], [38, 60]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" className="fill-current" />) : null}
          {kind === "undercut" ? <path d="M42,64 q5,9 10,0 M148,64 q5,9 10,0" className="fill-none stroke-current" strokeWidth="2.2" /> : null}
        </>
      ) : (
        <>
          <path d="M20,40 L82,40 L92,84 L20,84 Z" className={METAL} strokeWidth="1.6" />
          <path d="M180,40 L118,40 L108,84 L180,84 Z" className={METAL} strokeWidth="1.6" />
          <path d="M82,40 L118,40 L108,84 L92,84 Z" className={WELD} strokeWidth="1.4" />
          {kind === "fusion" ? <path d="M82,42 L88,42 L96,82 L92,84 Z" className="fill-bg stroke-current" strokeWidth="1" /> : null}
          {kind === "inclusion" ? <path d="M96,52 l7,3 l-2,7 l-7,-3 z M98,68 l6,2 l-2,6 l-6,-2 z" className="fill-current" /> : null}
        </>
      )}
    </Fig>
  );
}

export function DefectDiagnoser() {
  const [d, setD] = useState<Defect>("porosity");
  const x = DEFECTS.find((v) => v.id === d)!;
  return (
    <div className="space-y-3">
      <Aid />
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("interactive.chooseDefect")}>
        {DEFECTS.map((v) => (
          <Chip key={v.id} active={d === v.id} onClick={() => setD(v.id)}>
            {v.name}
          </Chip>
        ))}
      </div>
      <div className="mx-auto max-w-sm">
        <DefectSketch kind={d} />
      </div>
      <Detail title={`${x.name}: ${x.look}`}>
        <p className="font-semibold">{t("interactive.commonCauses")}</p>
        <ul className="list-disc space-y-0.5 pl-5">
          {x.causes.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p className="pt-1 font-semibold">{t("interactive.whatToCheck")}</p>
        <ul className="list-disc space-y-0.5 pl-5">
          {x.check.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
      </Detail>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 8. Joint and position explorer
// ---------------------------------------------------------------------------------------------
type Joint = "bead" | "tee" | "lap" | "butt" | "pipeplate" | "pipepipe";
type Pos = "flat" | "horizontal" | "vertical" | "overhead";
const JOINTS: { id: Joint; name: string; aim: string }[] = [
  { id: "bead", name: "Bead on plate", aim: "Run the bead along a straight line on the plate and keep the torch angles steady." },
  { id: "tee", name: "T joint", aim: "Aim at the corner where the two plates meet so both plates are heated evenly." },
  { id: "lap", name: "Lap joint", aim: "Aim at the edge of the top plate where it meets the lower plate, so the edge does not melt away." },
  { id: "butt", name: "Butt joint", aim: "Aim along the joint line between the two plates and keep the torch centered." },
  { id: "pipeplate", name: "Pipe to plate", aim: "Aim at the junction of pipe and plate and keep the same angles as you move around the pipe." },
  { id: "pipepipe", name: "Pipe to pipe", aim: "Aim along the joint line and keep the same angles all the way around the pipe." },
];
const POSITIONS: { id: Pos; name: string; watch: string }[] = [
  { id: "flat", name: "Flat", watch: "Gravity holds the pool in place, so this is the most forgiving position." },
  { id: "horizontal", name: "Horizontal", watch: "The pool can sag toward the lower plate, so keep the heat from building up." },
  { id: "vertical", name: "Vertical", watch: "The pool tends to run downward, so keep it small and keep moving." },
  { id: "overhead", name: "Overhead", watch: "The pool can drip, so keep it small and keep a steady speed. Take extra care with safety." },
];

function JointSketch({ kind }: { kind: Joint }) {
  return (
    <Fig id={`d-joint-${kind}`} title={`${kind} joint sketch`} desc={`Simple sketch of a ${kind} joint.`} viewBox="0 0 160 100">
      {kind === "bead" ? (
        <>
          <rect x="15" y="54" width="130" height="16" className={METAL} strokeWidth="1.6" />
          <path d="M45,54 q35,-20 70,0 z" className={WELD} strokeWidth="1.4" />
        </>
      ) : null}
      {kind === "tee" ? (
        <>
          <rect x="15" y="62" width="130" height="14" className={METAL} strokeWidth="1.6" />
          <rect x="72" y="14" width="16" height="48" className={METAL} strokeWidth="1.6" />
          <path d="M88,62 l16,0 l-16,-14 z M72,62 l-16,0 l16,-14 z" className={WELD} strokeWidth="1.4" />
        </>
      ) : null}
      {kind === "lap" ? (
        <>
          <rect x="15" y="58" width="90" height="14" className={METAL} strokeWidth="1.6" />
          <rect x="60" y="44" width="90" height="14" className={METAL} strokeWidth="1.6" />
          <path d="M60,58 l-14,0 l14,-12 z" className={WELD} strokeWidth="1.4" />
        </>
      ) : null}
      {kind === "butt" ? (
        <>
          <path d="M15,50 L72,50 L78,72 L15,72 Z" className={METAL} strokeWidth="1.6" />
          <path d="M145,50 L88,50 L82,72 L145,72 Z" className={METAL} strokeWidth="1.6" />
          <path d="M72,50 L88,50 L82,72 L78,72 Z" className={WELD} strokeWidth="1.4" />
        </>
      ) : null}
      {kind === "pipeplate" ? (
        <>
          <rect x="15" y="70" width="130" height="14" className={METAL} strokeWidth="1.6" />
          <rect x="58" y="18" width="44" height="52" className={METAL} strokeWidth="1.6" />
          <ellipse cx="80" cy="18" rx="22" ry="6" className="fill-surface stroke-current" strokeWidth="1.6" />
          <path d="M58,70 l-10,0 l10,-10 z M102,70 l10,0 l-10,-10 z" className={WELD} strokeWidth="1.4" />
        </>
      ) : null}
      {kind === "pipepipe" ? (
        <>
          <rect x="15" y="30" width="62" height="44" className={METAL} strokeWidth="1.6" />
          <rect x="83" y="30" width="62" height="44" className={METAL} strokeWidth="1.6" />
          <rect x="75" y="28" width="10" height="48" className={WELD} strokeWidth="1.4" />
          <ellipse cx="15" cy="52" rx="6" ry="22" className="fill-surface stroke-current" strokeWidth="1.6" />
        </>
      ) : null}
    </Fig>
  );
}

function PositionSketch({ kind }: { kind: Pos }) {
  return (
    <Fig id={`d-pos-${kind}`} title={`${kind} position sketch`} desc={`Sketch of welding in the ${kind} position.`} viewBox="0 0 160 130">
      {kind === "flat" ? (
        <>
          <rect x="15" y="92" width="130" height="14" className={METAL} strokeWidth="1.6" />
          <path d="M45,92 q35,-14 70,0 z" className={WELD} strokeWidth="1.4" />
          <line x1="104" y1="22" x2="82" y2="86" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
        </>
      ) : null}
      {kind === "horizontal" ? (
        <>
          <rect x="62" y="14" width="14" height="104" className={METAL} strokeWidth="1.6" />
          <path d="M76,56 l9,0 l0,20 l-9,0 z" className={WELD} strokeWidth="1.4" />
          <line x1="128" y1="34" x2="92" y2="68" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
        </>
      ) : null}
      {kind === "vertical" ? (
        <>
          <rect x="62" y="14" width="14" height="104" className={METAL} strokeWidth="1.6" />
          <path d="M76,40 l9,0 l0,44 l-9,0 z" className={WELD} strokeWidth="1.4" />
          <line x1="124" y1="96" x2="92" y2="76" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
          <line x1="30" y1="100" x2="30" y2="34" className="stroke-current" strokeWidth="1.5" />
          <path d="M30,34 l-4,8 h8 z" className="fill-current" />
        </>
      ) : null}
      {kind === "overhead" ? (
        <>
          <rect x="15" y="22" width="130" height="14" className={METAL} strokeWidth="1.6" />
          <path d="M45,36 q35,12 70,0 z" className={WELD} strokeWidth="1.4" />
          <line x1="104" y1="108" x2="82" y2="44" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
        </>
      ) : null}
    </Fig>
  );
}

export function JointPositionExplorer() {
  const [joint, setJoint] = useState<Joint>("tee");
  const [pos, setPos] = useState<Pos>("flat");
  const j = JOINTS.find((x) => x.id === joint)!;
  const p = POSITIONS.find((x) => x.id === pos)!;
  return (
    <div className="space-y-3">
      <Aid />
      <p className="text-sm font-medium">{t("interactive.chooseJoint")}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("interactive.chooseJoint")}>
        {JOINTS.map((x) => (
          <Chip key={x.id} active={joint === x.id} onClick={() => setJoint(x.id)}>
            {x.name}
          </Chip>
        ))}
      </div>
      <p className="text-sm font-medium">{t("interactive.choosePosition")}</p>
      <div className="flex flex-wrap gap-2" role="group" aria-label={t("interactive.choosePosition")}>
        {POSITIONS.map((x) => (
          <Chip key={x.id} active={pos === x.id} onClick={() => setPos(x.id)}>
            {x.name}
          </Chip>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <JointSketch kind={joint} />
        <PositionSketch kind={pos} />
      </div>
      <Detail title={`${j.name}, ${p.name.toLowerCase()} position`}>
        <p>
          <span className="font-semibold">{t("interactive.whereToAim")}</span> {j.aim}
        </p>
        <p>
          <span className="font-semibold">{t("interactive.watchFor")}</span> {p.watch}
        </p>
        <p className="text-sm text-muted">{t("interactive.positionNote")}</p>
      </Detail>
    </div>
  );
}
