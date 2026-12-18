import type React from "react";
import { Fig, Txt, METAL, WELD } from "./Fig";

/**
 * Hand-drawn teaching diagrams (inline SVG, no external images).
 * They are schematic: shapes show the idea, not exact proportions or numeric values.
 */

// ---------------------------------------------------------------------------------------------
// 1. AT Weldsim control panel (numbered as in the machine manual)
// ---------------------------------------------------------------------------------------------
export const CONTROL_PANEL_PARTS: { n: number; label: string }[] = [
  { n: 1, label: "Voltage adjustment" },
  { n: 2, label: "Polarity selection (set it before starting the weld; changing it during the exercise has no effect)" },
  { n: 3, label: "Amperage or wire speed adjustment" },
  { n: 4, label: "Amperage or wire speed selection" },
  { n: 5, label: "Trigger selection of the torch: two-times (2T) or four-times (4T)" },
  { n: 6, label: "Shielding gas flow adjustment" },
  { n: 7, label: "Navigation buttons: left, right, up, down" },
  { n: 8, label: "OK: confirms a choice and opens the welding specification during practice" },
  { n: 9, label: "Cancel: exit or go back" },
  { n: 10, label: "AR button: activates augmented reality" },
  { n: 12, label: "System settings (administrator only) and video settings during an exercise" },
  { n: 13, label: "On/Off button" },
  { n: 14, label: "Helmet light intensity" },
  { n: 15, label: "Helmet sound volume" },
  { n: 16, label: "Zoom of the helmet and simulator displays" },
];

function Badge({ x, y, n, onSelect, active }: { x: number; y: number; n: number; onSelect?: (n: number) => void; active?: boolean }) {
  const interactive = !!onSelect;
  return (
    <g
      {...(interactive
        ? {
            role: "button",
            tabIndex: 0,
            "aria-label": `Part ${n}`,
            "aria-pressed": !!active,
            style: { cursor: "pointer" },
            onClick: () => onSelect!(n),
            onKeyDown: (e: React.KeyboardEvent) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onSelect!(n);
              }
            },
          }
        : {})}
    >
      {interactive ? <circle cx={x} cy={y} r={15} className="fill-transparent stroke-none" /> : null}
      <circle cx={x} cy={y} r={active ? 11.5 : 9} className={active ? "fill-text stroke-none" : "fill-primary stroke-none"} />
      <Txt x={x} y={y + 4} anchor="middle" size={11} bold className={active ? "text-bg" : "text-primary-fg"}>
        {n}
      </Txt>
    </g>
  );
}

export function ControlPanelDiagram({ selected = null, onSelect, showList = true }: { selected?: number | null; onSelect?: (n: number) => void; showList?: boolean } = {}) {
  return (
    <div>
      <Fig
        id="d-panel"
        title="AT Weldsim control panel, schematic"
        desc="A simplified front panel with fifteen numbered parts: voltage, polarity, amperage or wire speed, trigger mode, gas flow, navigation buttons with OK in the centre, Cancel, AR button, settings, power, light, volume and zoom. A numbered list follows the picture."
        viewBox="0 0 360 200"
      >
        <rect x="8" y="8" width="344" height="184" rx="14" className="fill-surface-2 stroke-current" strokeWidth="2" />
        {/* knobs */}
        {[
          { x: 50, n: 1 },
          { x: 110, n: 2 },
          { x: 170, n: 3 },
        ].map((k) => (
          <g key={k.n}>
            <circle cx={k.x} cy={52} r={20} className="fill-surface stroke-current" strokeWidth="2" />
            <line x1={k.x} y1={52} x2={k.x + 8} y2={42} className="stroke-current" strokeWidth="3" strokeLinecap="round" />
            <Badge x={k.x} y={86} n={k.n} onSelect={onSelect} active={selected === k.n} />
          </g>
        ))}
        <rect x="218" y="36" width="36" height="32" rx="8" className="fill-surface stroke-current" strokeWidth="2" />
        <Badge x={236} y={86} n={4} onSelect={onSelect} active={selected === 4} />
        <rect x="272" y="36" width="60" height="32" rx="16" className="fill-surface stroke-current" strokeWidth="2" />
        <Txt x={302} y={56} anchor="middle" size={11}>2T / 4T</Txt>
        <Badge x={302} y={86} n={5} onSelect={onSelect} active={selected === 5} />
        {/* gas flow */}
        <circle cx={50} cy={142} r={20} className="fill-surface stroke-current" strokeWidth="2" />
        <line x1={50} y1={142} x2={42} y2={132} className="stroke-current" strokeWidth="3" strokeLinecap="round" />
        <Badge x={50} y={176} n={6} onSelect={onSelect} active={selected === 6} />
        {/* navigation cross with OK */}
        <g transform="translate(130,140)">
          <rect x="-12" y="-34" width="24" height="22" rx="5" className="fill-surface stroke-current" strokeWidth="2" />
          <rect x="-12" y="12" width="24" height="22" rx="5" className="fill-surface stroke-current" strokeWidth="2" />
          <rect x="-36" y="-11" width="22" height="22" rx="5" className="fill-surface stroke-current" strokeWidth="2" />
          <rect x="14" y="-11" width="22" height="22" rx="5" className="fill-surface stroke-current" strokeWidth="2" />
          <circle r="11" className="fill-primary-soft stroke-current" strokeWidth="2" />
          <Txt x={0} y={4} anchor="middle" size={10} bold>OK</Txt>
        </g>
        <Badge x={94} y={176} n={7} onSelect={onSelect} active={selected === 7} />
        <Badge x={150} y={176} n={8} onSelect={onSelect} active={selected === 8} />
        {/* cancel and AR */}
        <rect x="190" y="124" width="46" height="28" rx="8" className="fill-surface stroke-current" strokeWidth="2" />
        <Txt x={213} y={142} anchor="middle" size={10}>Cancel</Txt>
        <Badge x={213} y={176} n={9} onSelect={onSelect} active={selected === 9} />
        <rect x="246" y="124" width="46" height="28" rx="8" className="fill-primary-soft stroke-current" strokeWidth="2" />
        <Txt x={269} y={142} anchor="middle" size={10} bold>AR</Txt>
        <Badge x={269} y={176} n={10} onSelect={onSelect} active={selected === 10} />
        {/* small round buttons: the number sits on the button itself */}
        {[
          { x: 318, y: 108, n: 12 },
          { x: 342, y: 108, n: 13 },
          { x: 318, y: 136, n: 14 },
          { x: 342, y: 136, n: 15 },
          { x: 330, y: 164, n: 16 },
        ].map((b) => (
          <Badge key={b.n} x={b.x} y={b.y} n={b.n} />
        ))}
      </Fig>
      <p className="mt-1 text-sm text-muted">Schematic only. The layout on your machine may look a little different. The numbers follow the machine manual.</p>
      {showList ? (
      <ol className="mt-2 space-y-1 text-sm">
        {CONTROL_PANEL_PARTS.map((p) => (
          <li key={p.n} className="flex gap-2">
            <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-fg">{p.n}</span>
            <span>{p.label}</span>
          </li>
        ))}
      </ol>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// 2. Work angle and travel angle
// ---------------------------------------------------------------------------------------------
export function WorkTravelAngleDiagram() {
  return (
    <Fig
      id="d-angles"
      title="Work angle and travel angle"
      desc="Three small drawings. Left: end view of a groove joint showing the work angle as the tilt of the torch sideways from the line straight up from the plates. Middle: end view of a fillet joint where the work angle is measured between the torch and the plates, with the torch aimed into the corner. Right: side view showing the travel angle as the tilt of the torch forward or backward along the weld direction."
      viewBox="0 0 540 230"
    >
      {/* (a) groove, end view */}
      <g>
        <path d="M10,130 L70,130 L88,170 L10,170 Z" className={METAL} strokeWidth="2" />
        <path d="M170,130 L110,130 L92,170 L170,170 Z" className={METAL} strokeWidth="2" />
        <line x1="90" y1="128" x2="90" y2="30" className="stroke-current" strokeDasharray="5 4" strokeWidth="1.5" />
        <line x1="90" y1="128" x2="122" y2="32" className="stroke-primary" strokeWidth="6" strokeLinecap="round" />
        <path d="M90,80 A48,48 0 0 1 104,81" className="stroke-current" fill="none" strokeWidth="1.5" />
        <Txt x={112} y={72} size={11} bold>work angle</Txt>
        <Txt x={90} y={196} anchor="middle" size={12} bold>Groove joint</Txt>
        <Txt x={90} y={212} anchor="middle" size={10}>(end view)</Txt>
      </g>
      {/* (b) fillet, end view */}
      <g transform="translate(180,0)">
        <rect x="10" y="150" width="150" height="20" className={METAL} strokeWidth="2" />
        <rect x="70" y="60" width="20" height="90" className={METAL} strokeWidth="2" />
        <path d="M90,150 L110,150 L90,130 Z" className={WELD} strokeWidth="1.5" />
        <line x1="150" y1="40" x2="96" y2="144" className="stroke-primary" strokeWidth="6" strokeLinecap="round" />
        <line x1="96" y1="144" x2="160" y2="144" className="stroke-current" strokeDasharray="5 4" strokeWidth="1.5" />
        <path d="M134,144 A38,38 0 0 0 126,120" className="stroke-current" fill="none" strokeWidth="1.5" />
        <Txt x={140} y={118} size={11} bold>work angle</Txt>
        <Txt x={90} y={196} anchor="middle" size={12} bold>Fillet joint</Txt>
        <Txt x={90} y={212} anchor="middle" size={10}>(end view)</Txt>
      </g>
      {/* (c) travel angle, side view */}
      <g transform="translate(360,0)">
        <rect x="10" y="150" width="160" height="20" className={METAL} strokeWidth="2" />
        <path d="M70,150 q20,-14 40,0 z" className={WELD} strokeWidth="1.5" />
        <line x1="90" y1="148" x2="90" y2="40" className="stroke-current" strokeDasharray="5 4" strokeWidth="1.5" />
        <line x1="90" y1="148" x2="62" y2="46" className="stroke-primary" strokeWidth="6" strokeLinecap="round" />
        <path d="M90,100 A52,52 0 0 0 76,98" className="stroke-current" fill="none" strokeWidth="1.5" />
        <Txt x={96} y={96} size={11} bold>travel angle</Txt>
        <line x1="20" y1="30" x2="70" y2="30" className="stroke-current" strokeWidth="2" markerEnd="url(#d-angles-arrow)" />
        <Txt x={20} y={22} size={10}>travel direction</Txt>
        <Txt x={90} y={196} anchor="middle" size={12} bold>Travel angle</Txt>
        <Txt x={90} y={212} anchor="middle" size={10}>(side view)</Txt>
      </g>
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 3. Push versus drag
// ---------------------------------------------------------------------------------------------
export function PushDragDiagram() {
  const panel = (push: boolean) => (
    <g transform={`translate(${push ? 0 : 200},0)`}>
      <rect x="10" y="150" width="170" height="18" className={METAL} strokeWidth="2" />
      <path d="M10,150 L80,150 q10,-12 20,0 z" className={WELD} strokeWidth="1.5" />
      {/* travel direction is always to the right */}
      <line x1="30" y1="28" x2="90" y2="28" className="stroke-current" strokeWidth="2" markerEnd="url(#d-pushdrag-arrow)" />
      <Txt x={30} y={20} size={10}>travel direction</Txt>
      {push ? (
        <line x1="100" y1="148" x2="140" y2="52" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
      ) : (
        <line x1="100" y1="148" x2="60" y2="52" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
      )}
      <line x1="100" y1="148" x2="100" y2="60" className="stroke-current" strokeDasharray="5 4" strokeWidth="1.5" />
      <Txt x={95} y={190} anchor="middle" size={12} bold>{push ? "Push (forehand)" : "Drag (backhand)"}</Txt>
      <Txt x={95} y={206} anchor="middle" size={10}>{push ? "torch points the way you travel" : "torch points back at the finished weld"}</Txt>
    </g>
  );
  return (
    <Fig
      id="d-pushdrag"
      title="Push and drag technique"
      desc="Two side views of a torch moving to the right. In the push technique the torch leans so that it points in the direction of travel, ahead of the weld. In the drag technique the torch leans back so that it points toward the finished weld behind it."
      viewBox="0 0 400 220"
    >
      {panel(true)}
      {panel(false)}
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 4. CTWD and arc length
// ---------------------------------------------------------------------------------------------
export function CtwdArcDiagram() {
  return (
    <Fig
      id="d-ctwd"
      title="Contact tip to work distance and arc length"
      desc="Side view of a welding torch. The nozzle surrounds the contact tip. The wire comes out of the tip. The contact tip to work distance, CTWD, is measured from the end of the contact tip to the workpiece. The arc length is only the gap between the end of the wire and the weld pool."
      viewBox="0 0 360 250"
    >
      <rect x="10" y="205" width="230" height="22" className={METAL} strokeWidth="2" />
      <ellipse cx="125" cy="205" rx="32" ry="7" className="fill-primary stroke-current" strokeWidth="1.5" />
      {/* nozzle */}
      <path d="M80,12 L170,12 L156,70 L94,70 Z" className="fill-surface-2 stroke-current" strokeWidth="2" />
      <Txt x={125} y={34} anchor="middle" size={10}>nozzle</Txt>
      <text x={125} y={50} textAnchor="middle" fontSize={9} className="fill-current">shielding gas</text>
      {/* contact tip */}
      <rect x="116" y="70" width="18" height="34" className="fill-surface stroke-current" strokeWidth="2" />
      <Txt x={60} y={92} anchor="end" size={10}>contact tip</Txt>
      <line x1="64" y1="90" x2="114" y2="90" className="stroke-current" strokeWidth="1" />
      {/* wire and arc */}
      <line x1="125" y1="104" x2="125" y2="178" className="stroke-current" strokeWidth="3" />
      <path d="M125,178 L116,200 L134,200 Z" className="fill-warn-soft stroke-current" strokeWidth="1" opacity="0.9" />
      {/* dimension: CTWD */}
      <line x1="200" y1="104" x2="200" y2="205" className="stroke-current" strokeWidth="2" markerStart="url(#d-ctwd-arrow)" markerEnd="url(#d-ctwd-arrow)" />
      <line x1="136" y1="104" x2="206" y2="104" className="stroke-current" strokeDasharray="3 3" strokeWidth="1" />
      <Txt x={210} y={150} size={12} bold>CTWD</Txt>
      <Txt x={210} y={166} size={10}>tip to work</Txt>
      {/* dimension: stick-out */}
      <line x1="160" y1="104" x2="160" y2="178" className="stroke-primary" strokeWidth="2" markerStart="url(#d-ctwd-arrow)" markerEnd="url(#d-ctwd-arrow)" />
      <Txt x={166} y={130} size={10} className="text-primary">stick-out</Txt>
      {/* dimension: arc length */}
      <line x1="90" y1="178" x2="90" y2="205" className="stroke-current" strokeWidth="2" markerStart="url(#d-ctwd-arrow)" markerEnd="url(#d-ctwd-arrow)" />
      <Txt x={84} y={196} anchor="end" size={11} bold>arc length</Txt>
      <Txt x={125} y={246} anchor="middle" size={10}>Schematic. CTWD = stick-out + arc length.</Txt>
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 5. Metal transfer modes
// ---------------------------------------------------------------------------------------------
export function TransferModesDiagram() {
  const col = (i: number) => 10 + i * 130;
  const wave = (i: number, d: string, volt = false) => <path d={d} transform={`translate(${col(i)},0)`} className={volt ? "stroke-info" : "stroke-primary"} fill="none" strokeWidth="2" />;
  return (
    <Fig
      id="d-transfer"
      title="Metal transfer modes"
      desc="Four columns. Short-circuit transfer: the wire dips into the pool again and again, and the current trace rises and falls in a saw-tooth. Globular transfer: large irregular drops fall from the wire. Spray transfer: a fine steady stream of tiny droplets with a high flat current. Pulsed spray transfer: current pulses with one small droplet leaving the wire per pulse."
      viewBox="0 0 530 290"
    >
      {["Short-circuit", "Globular", "Spray", "Pulsed spray"].map((name, i) => (
        <g key={name} transform={`translate(${col(i)},0)`}>
          <Txt x={55} y={16} anchor="middle" size={11} bold>{name}</Txt>
          <rect x="0" y="118" width="110" height="14" className={METAL} strokeWidth="1.5" />
          <rect x="45" y="30" width="20" height="14" className="fill-surface stroke-current" strokeWidth="1.5" />
          <line x1="55" y1="44" x2="55" y2={i === 0 ? 104 : i === 1 ? 70 : 90} className="stroke-current" strokeWidth="2.5" />
          {i === 0 ? <path d="M55,104 l-8,14 h16 z" className={WELD} strokeWidth="1" /> : null}
          {i === 1 ? <circle cx="55" cy="82" r="11" className={WELD} strokeWidth="1.5" /> : null}
          {i === 1 ? <circle cx="68" cy="104" r="7" className={WELD} strokeWidth="1" /> : null}
          {i === 2 ? (
            <>
              <path d="M55,90 L55,118" className="stroke-primary" strokeWidth="1.5" strokeDasharray="2 4" />
              {[96, 104, 111].map((y) => <circle key={y} cx={55} cy={y} r="1.8" className="fill-primary" />)}
            </>
          ) : null}
          {i === 3 ? (
            <>
              <circle cx="55" cy="80" r="3.5" className="fill-primary" />
              <circle cx="55" cy="100" r="3.5" className="fill-primary" />
              <circle cx="55" cy="112" r="3" className="fill-primary" />
            </>
          ) : null}
          <Txt x={0} y={152} size={10}>current</Txt>
          <line x1="0" y1="188" x2="110" y2="188" className="stroke-current" strokeWidth="1" />
          <Txt x={0} y={212} size={10}>voltage</Txt>
          <line x1="0" y1="252" x2="110" y2="252" className="stroke-current" strokeWidth="1" />
        </g>
      ))}
      {wave(0, "M0,184 L10,160 L12,186 L26,158 L28,186 L44,160 L46,186 L62,158 L64,186 L80,160 L82,186 L98,158 L100,186")}
      {wave(1, "M0,176 L14,168 L30,180 L46,166 L62,182 L80,168 L98,178 L110,170")}
      {wave(2, "M0,162 L110,162")}
      {wave(3, "M0,182 L8,182 L10,158 L22,158 L24,182 L40,182 L42,158 L54,158 L56,182 L72,182 L74,158 L86,158 L88,182 L110,182")}
      {wave(0, "M0,228 L10,246 L12,228 L26,248 L28,228 L44,246 L46,228 L62,248 L64,228 L80,246 L82,228 L98,248 L100,228", true)}
      {wave(1, "M0,234 L14,238 L30,230 L46,240 L62,230 L80,238 L98,232 L110,236", true)}
      {wave(2, "M0,234 L110,234", true)}
      {wave(3, "M0,236 L8,236 L10,228 L22,228 L24,236 L40,236 L42,228 L54,228 L56,236 L72,236 L74,228 L86,228 L88,236 L110,236", true)}
      <Txt x={265} y={278} anchor="middle" size={10}>Simplified sketches of current (orange) and voltage (blue) over time. Not to scale.</Txt>
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 6. Joint types
// ---------------------------------------------------------------------------------------------
export function JointTypesDiagram() {
  const cell = (i: number) => ({ x: (i % 3) * 170, y: Math.floor(i / 3) * 130 });
  return (
    <Fig
      id="d-joints"
      title="Joint types"
      desc="Six small drawings: bead on plate, T joint, lap joint, butt joint, pipe to plate and pipe to pipe. Each shows the pieces of metal and where the weld bead sits."
      viewBox="0 0 510 260"
    >
      {/* bead on plate */}
      <g transform={`translate(${cell(0).x},${cell(0).y})`}>
        <rect x="15" y="60" width="130" height="18" className={METAL} strokeWidth="2" />
        <path d="M45,60 q35,-18 70,0 z" className={WELD} strokeWidth="1.5" />
        <Txt x={80} y={104} anchor="middle" size={12} bold>Bead on plate</Txt>
      </g>
      {/* T joint */}
      <g transform={`translate(${cell(1).x},${cell(1).y})`}>
        <rect x="15" y="68" width="130" height="16" className={METAL} strokeWidth="2" />
        <rect x="72" y="18" width="16" height="50" className={METAL} strokeWidth="2" />
        <path d="M88,68 l16,0 l-16,-14 z M72,68 l-16,0 l16,-14 z" className={WELD} strokeWidth="1.5" />
        <Txt x={80} y={104} anchor="middle" size={12} bold>T joint</Txt>
      </g>
      {/* lap joint */}
      <g transform={`translate(${cell(2).x},${cell(2).y})`}>
        <rect x="15" y="62" width="90" height="14" className={METAL} strokeWidth="2" />
        <rect x="60" y="48" width="90" height="14" className={METAL} strokeWidth="2" />
        <path d="M60,62 l-14,0 l14,-12 z" className={WELD} strokeWidth="1.5" />
        <Txt x={80} y={104} anchor="middle" size={12} bold>Lap joint</Txt>
      </g>
      {/* butt joint */}
      <g transform={`translate(${cell(3).x},${cell(3).y})`}>
        <path d="M15,60 L72,60 L78,78 L15,78 Z" className={METAL} strokeWidth="2" />
        <path d="M145,60 L88,60 L82,78 L145,78 Z" className={METAL} strokeWidth="2" />
        <path d="M72,60 L88,60 L82,78 L78,78 Z" className={WELD} strokeWidth="1.5" />
        <Txt x={80} y={104} anchor="middle" size={12} bold>Butt joint</Txt>
      </g>
      {/* pipe to plate */}
      <g transform={`translate(${cell(4).x},${cell(4).y})`}>
        <rect x="15" y="72" width="130" height="14" className={METAL} strokeWidth="2" />
        <rect x="58" y="20" width="44" height="52" className={METAL} strokeWidth="2" />
        <ellipse cx="80" cy="20" rx="22" ry="6" className="fill-surface stroke-current" strokeWidth="2" />
        <path d="M58,72 l-10,0 l10,-10 z M102,72 l10,0 l-10,-10 z" className={WELD} strokeWidth="1.5" />
        <Txt x={80} y={108} anchor="middle" size={12} bold>Pipe to plate</Txt>
      </g>
      {/* pipe to pipe */}
      <g transform={`translate(${cell(5).x},${cell(5).y})`}>
        <rect x="15" y="40" width="62" height="44" className={METAL} strokeWidth="2" />
        <rect x="83" y="40" width="62" height="44" className={METAL} strokeWidth="2" />
        <rect x="75" y="38" width="10" height="48" className={WELD} strokeWidth="1.5" />
        <ellipse cx="15" cy="62" rx="6" ry="22" className="fill-surface stroke-current" strokeWidth="2" />
        <Txt x={80} y={108} anchor="middle" size={12} bold>Pipe to pipe</Txt>
      </g>
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 7. Welding positions
// ---------------------------------------------------------------------------------------------
export function WeldPositionsDiagram() {
  const names = ["Flat", "Horizontal", "Vertical", "Overhead"];
  return (
    <Fig
      id="d-positions"
      title="Welding positions"
      desc="Four drawings with a torch and a plate. Flat: the plate lies flat and the torch works from above. Horizontal: the plate stands upright and the weld runs sideways. Vertical: the plate stands upright and the weld runs up or down. Overhead: the plate is above the welder and the torch works from below."
      viewBox="0 0 520 205"
    >
      {names.map((n, i) => (
        <g key={n} transform={`translate(${i * 130},0)`}>
          <Txt x={60} y={176} anchor="middle" size={12} bold>{n}</Txt>
          <Txt x={60} y={192} anchor="middle" size={10}>{["plate lies flat", "weld runs sideways", "weld runs up or down", "torch works from below"][i]}</Txt>
          {i === 0 ? (
            <>
              <rect x="10" y="110" width="100" height="14" className={METAL} strokeWidth="2" />
              <path d="M30,110 q30,-12 60,0 z" className={WELD} strokeWidth="1.5" />
              <line x1="86" y1="32" x2="62" y2="104" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
            </>
          ) : null}
          {i === 1 ? (
            <>
              <rect x="50" y="20" width="14" height="120" className={METAL} strokeWidth="2" />
              <path d="M64,70 l10,-0 l0,22 l-10,0 z" className={WELD} strokeWidth="1.5" />
              <line x1="110" y1="46" x2="76" y2="82" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
            </>
          ) : null}
          {i === 2 ? (
            <>
              <rect x="50" y="20" width="14" height="120" className={METAL} strokeWidth="2" />
              <path d="M64,52 l10,0 l0,50 l-10,0 z" className={WELD} strokeWidth="1.5" />
              <line x1="108" y1="108" x2="78" y2="88" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
              <line x1="20" y1="120" x2="20" y2="44" className="stroke-current" strokeWidth="1.5" markerEnd="url(#d-positions-arrow)" />
            </>
          ) : null}
          {i === 3 ? (
            <>
              <rect x="10" y="26" width="100" height="14" className={METAL} strokeWidth="2" />
              <path d="M30,40 q30,12 60,0 z" className={WELD} strokeWidth="1.5" />
              <line x1="86" y1="130" x2="62" y2="48" className="stroke-primary" strokeWidth="7" strokeLinecap="round" />
            </>
          ) : null}
        </g>
      ))}
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 8. Weld defects
// ---------------------------------------------------------------------------------------------
export function WeldDefectsDiagram() {
  const cell = (i: number) => ({ x: (i % 3) * 170, y: Math.floor(i / 3) * 150 });
  return (
    <Fig
      id="d-defects"
      title="Weld defects"
      desc="Five sketches. Porosity: small round holes in the bead. Spatter: small metal balls scattered beside the bead. Inclusion: dark pieces of foreign material trapped inside the weld. Lack of fusion: a gap where the weld metal did not join the side of the joint. Undercut: a groove melted into the plate at the edge of the bead."
      viewBox="0 0 510 300"
    >
      {/* porosity */}
      <g transform={`translate(${cell(0).x},${cell(0).y})`}>
        <rect x="15" y="64" width="130" height="16" className={METAL} strokeWidth="2" />
        <path d="M30,64 q50,-26 100,0 z" className={WELD} strokeWidth="1.5" />
        {[
          [58, 60, 3],
          [80, 57, 4],
          [99, 60, 3],
          [113, 63, 2],
        ].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} className="fill-bg stroke-current" strokeWidth="1" />)}
        <Txt x={80} y={112} anchor="middle" size={12} bold>Porosity</Txt>
      </g>
      {/* spatter */}
      <g transform={`translate(${cell(1).x},${cell(1).y})`}>
        <rect x="15" y="64" width="130" height="16" className={METAL} strokeWidth="2" />
        <path d="M40,64 q40,-22 80,0 z" className={WELD} strokeWidth="1.5" />
        {[
          [28, 60],
          [134, 58],
          [20, 52],
          [126, 50],
          [140, 61],
          [34, 62],
        ].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.5" className="fill-current" />)}
        <Txt x={80} y={112} anchor="middle" size={12} bold>Spatter</Txt>
      </g>
      {/* inclusion */}
      <g transform={`translate(${cell(2).x},${cell(2).y})`}>
        <path d="M15,48 L72,48 L78,86 L15,86 Z" className={METAL} strokeWidth="2" />
        <path d="M145,48 L88,48 L82,86 L145,86 Z" className={METAL} strokeWidth="2" />
        <path d="M72,48 L88,48 L82,86 L78,86 Z" className={WELD} strokeWidth="1.5" />
        <path d="M76,58 l6,3 l-2,6 l-6,-2 z M80,72 l5,2 l-2,5 l-5,-2 z" className="fill-current" />
        <Txt x={80} y={112} anchor="middle" size={12} bold>Inclusion</Txt>
      </g>
      {/* lack of fusion */}
      <g transform={`translate(${cell(3).x},${cell(3).y})`}>
        <path d="M15,48 L66,48 L78,86 L15,86 Z" className={METAL} strokeWidth="2" />
        <path d="M145,48 L94,48 L82,86 L145,86 Z" className={METAL} strokeWidth="2" />
        <path d="M70,48 L90,48 L82,86 L78,86 Z" className={WELD} strokeWidth="1.5" />
        <path d="M66,52 L70,50 L77,84 L74,86 Z" className="fill-bg stroke-current" strokeWidth="1" />
        <Txt x={80} y={112} anchor="middle" size={12} bold>Lack of fusion</Txt>
      </g>
      {/* undercut */}
      <g transform={`translate(${cell(4).x},${cell(4).y})`}>
        <path d="M15,64 L42,64 q4,6 10,0 L108,64 q4,6 10,0 L145,64 L145,80 L15,80 Z" className={METAL} strokeWidth="2" />
        <path d="M52,64 q28,-24 56,0 z" className={WELD} strokeWidth="1.5" />
        <path d="M42,64 q4,7 10,0 M108,64 q4,7 10,0" className="stroke-current" fill="none" strokeWidth="2" />
        <Txt x={80} y={112} anchor="middle" size={12} bold>Undercut</Txt>
      </g>
    </Fig>
  );
}

// ---------------------------------------------------------------------------------------------
// 9. Weld bead cross-section
// ---------------------------------------------------------------------------------------------
export function BeadCrossSectionDiagram() {
  return (
    <Fig
      id="d-bead"
      title="Weld bead cross-section"
      desc="Cross-section of a bead on a plate. Reinforcement is the part of the bead above the plate surface. Penetration is how deep the weld metal reaches below the surface. The toe is the line where the bead edge meets the plate surface."
      viewBox="0 0 360 220"
    >
      <rect x="20" y="100" width="320" height="80" className={METAL} strokeWidth="2" />
      <path d="M110,100 q70,-52 140,0 z" className={WELD} strokeWidth="2" />
      <path d="M110,100 Q180,170 250,100 z" className="fill-primary stroke-current" strokeWidth="2" opacity="0.65" />
      <path d="M98,100 Q180,196 262,100" className="stroke-current" fill="none" strokeDasharray="4 4" strokeWidth="1.2" />
      {/* labels */}
      <line x1="180" y1="76" x2="270" y2="40" className="stroke-current" strokeWidth="1" />
      <Txt x={274} y={38} size={12} bold>Reinforcement</Txt>
      <line x1="180" y1="150" x2="262" y2="166" className="stroke-current" strokeWidth="1" />
      <Txt x={268} y={170} size={12} bold>Penetration</Txt>
      <line x1="110" y1="100" x2="64" y2="64" className="stroke-current" strokeWidth="1" />
      <Txt x={20} y={58} size={12} bold>Toe</Txt>
      <Txt x={180} y={212} anchor="middle" size={10}>Dashed line: the heat-affected area around the weld</Txt>
    </Fig>
  );
}
