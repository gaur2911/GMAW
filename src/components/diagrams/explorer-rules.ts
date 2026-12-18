/**
 * Rules behind the Parameter Explorer. This is a TEACHING AID, not a physics simulation:
 * each slider is a plain 1 to 5 scale (low to high) with no units, and the messages state
 * general GMAW tendencies in plain language. Nothing here is a setting for a real machine.
 */

export interface ExplorerInput {
  voltage: number; // 1 low .. 5 high
  wireSpeed: number;
  gasFlow: number;
  travelSpeed: number;
  ctwd: number;
}

export interface BeadLook {
  width: number; // 0..1
  height: number; // reinforcement 0..1
  penetration: number; // 0..1
  spatter: number; // 0..3 how many spatter dots
  pores: number; // 0..3 how many pores
  undercut: boolean;
  uneven: boolean;
}

export const DEFAULTS: ExplorerInput = { voltage: 3, wireSpeed: 3, gasFlow: 3, travelSpeed: 3, ctwd: 3 };

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export function beadLook(i: ExplorerInput): BeadLook {
  // Current follows wire feed speed, and drops a little when the stick-out is long.
  const current = clamp(i.wireSpeed - (i.ctwd - 3) * 0.5, 1, 5);
  const width = clamp(0.5 + (i.voltage - 3) * 0.12 - (i.travelSpeed - 3) * 0.12 + (i.wireSpeed - 3) * 0.05, 0.15, 1);
  const height = clamp(0.5 + (i.wireSpeed - 3) * 0.12 - (i.travelSpeed - 3) * 0.14 - (i.voltage - 3) * 0.08, 0.1, 1);
  const penetration = clamp(0.45 + (current - 3) * 0.14 - (i.travelSpeed - 3) * 0.1 + (i.ctwd < 3 ? 0.05 : 0), 0.05, 1);
  const spatter = clamp(Math.round(Math.max(0, i.voltage - 3.5) * 1.4 + Math.max(0, i.ctwd - 3.5) * 1.4 + (i.voltage < 1.5 ? 1 : 0)), 0, 3);
  const pores = clamp(Math.round(Math.max(0, 2 - i.gasFlow) * 1.5 + Math.max(0, i.gasFlow - 4.5) * 2 + Math.max(0, i.ctwd - 4.5)), 0, 3);
  return { width, height, penetration, spatter, pores, undercut: i.travelSpeed >= 4.5 && i.voltage >= 3.5, uneven: i.travelSpeed >= 4.5 || i.travelSpeed <= 1.5 };
}

/** Plain-language messages about what the current slider settings tend to do. */
export function explain(i: ExplorerInput): string[] {
  const m: string[] = [];
  if (i.voltage >= 4) m.push("High voltage makes the arc longer. The bead gets wider and flatter, and spatter becomes more likely.");
  if (i.voltage <= 2) m.push("Low voltage makes the arc shorter. The bead gets narrow and tall, and the wire can stub into the work.");
  if (i.wireSpeed >= 4) m.push("A fast wire feed means more current. Penetration and bead size go up.");
  if (i.wireSpeed <= 2) m.push("A slow wire feed means less current. Penetration is shallow and the bead is small.");
  if (i.gasFlow <= 2) m.push("Too little shielding gas leaves the weld pool exposed to air. Porosity (tiny holes) becomes likely.");
  if (i.gasFlow >= 5) m.push("Too much gas flow can create turbulence that pulls air into the pool, which can also cause porosity.");
  if (i.travelSpeed >= 4) m.push("Moving too fast gives a narrow, thin bead with little penetration, and can leave a groove at the edges (undercut).");
  if (i.travelSpeed <= 2) m.push("Moving too slowly piles up weld metal. The bead becomes wide and heavy, and metal can roll over the edges.");
  if (i.ctwd >= 4) m.push("A long contact tip to work distance lowers the current for the same wire speed. Penetration drops, spatter rises and shielding gets weaker.");
  if (i.ctwd <= 2) m.push("A short contact tip to work distance raises the current. Penetration goes up and the contact tip heats up more.");
  if (m.length === 0) m.push("These settings are balanced in this simple model: a smooth bead with good fusion and little spatter. On the real machine, use the targets shown for your exercise.");
  return m;
}
