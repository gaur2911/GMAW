/**
 * Catalogue of the built-in diagrams. Plain data only, so the server (course generator, tutor)
 * and the browser (diagram components) share one list of valid ids.
 *
 * Two kinds:
 *   - static diagrams  : drawings used inside lessons and tutor answers
 *   - interactive ones : tap, slide or choose to explore. Each course module gets one or two of these.
 */
export interface DiagramInfo {
  id: string;
  title: string;
  /** Used in prompts so the model knows when a diagram is useful. */
  about: string;
  interactive?: boolean;
}

export const DIAGRAMS: DiagramInfo[] = [
  { id: "control-panel", title: "AT Weldsim control panel", about: "numbered parts of the simulator control panel: voltage, polarity, amperage or wire speed, trigger 2T/4T, gas flow, navigation, OK, Cancel, AR button, lighting, volume, zoom" },
  { id: "work-travel-angle", title: "Work angle and travel angle", about: "work angle versus travel angle for groove (butt) and fillet joints" },
  { id: "push-drag", title: "Push and drag technique", about: "push (forehand) versus drag (backhand) travel direction" },
  { id: "ctwd-arc-length", title: "Contact tip to work distance and arc length", about: "CTWD (stick-out) versus arc length" },
  { id: "transfer-modes", title: "Metal transfer modes", about: "short-circuit, globular, spray and pulsed spray transfer with simple current and voltage sketches" },
  { id: "joint-types", title: "Joint types", about: "bead on plate, T joint, lap joint, butt joint, pipe to plate, pipe to pipe" },
  { id: "weld-positions", title: "Welding positions", about: "flat, horizontal, vertical and overhead positions" },
  { id: "weld-defects", title: "Weld defects", about: "sketches of porosity, spatter, inclusion, lack of fusion and undercut" },
  { id: "bead-cross-section", title: "Weld bead cross-section", about: "penetration, reinforcement and toe of a weld bead" },

  // ---- interactive ----
  { id: "control-panel-explorer", title: "Control panel explorer", interactive: true, about: "tap any numbered part of the AT Weldsim control panel to see what it does. Fits safety and machine basics." },
  { id: "analysis-screen-explorer", title: "Analysis screen explorer", interactive: true, about: "tap parts of the Analysis screen (pass selector, scores, parameter values, graphs) to learn how to read the results. Fits machine basics and results." },
  { id: "gmaw-process-explorer", title: "GMAW process explorer", interactive: true, about: "tap the power source, wire feeder, torch, shielding gas, arc and work clamp in a process schematic. Fits process fundamentals." },
  { id: "transfer-mode-explorer", title: "Metal transfer explorer", interactive: true, about: "choose short-circuit, globular, spray or pulsed spray and watch the droplet behaviour with a comparison. Fits shielding gas, wire and transfer modes." },
  { id: "torch-angle-explorer", title: "Torch angle explorer", interactive: true, about: "move sliders for work angle and travel angle (push or drag) and see the torch tilt. Fits welding technique." },
  { id: "parameter-explorer", title: "Parameter explorer", interactive: true, about: "sliders for voltage, wire feed speed, gas flow, travel speed and CTWD change a qualitative bead picture. Fits equipment settings." },
  { id: "defect-diagnoser", title: "Defect diagnoser", interactive: true, about: "choose a defect (porosity, spatter, undercut, lack of fusion, inclusion) to see a sketch, common causes and what to check. Fits defects and troubleshooting." },
  { id: "joint-position-explorer", title: "Joint and position explorer", interactive: true, about: "choose a joint type and a welding position to see sketches and where to aim and what to watch. Fits joints and positions." },
];

export const DIAGRAM_IDS = DIAGRAMS.map((d) => d.id);
export const INTERACTIVE_IDS = DIAGRAMS.filter((d) => d.interactive).map((d) => d.id);

export function isDiagramId(id: string): boolean {
  return DIAGRAM_IDS.includes(id);
}

export function isInteractiveId(id: string): boolean {
  return INTERACTIVE_IDS.includes(id);
}

/** Keeps only valid diagram ids (model output is never trusted). */
export function cleanDiagramIds(ids: string[] | undefined | null): string[] {
  return [...new Set((ids ?? []).filter(isDiagramId))];
}

export function diagramCatalogForPrompt(): string {
  return DIAGRAMS.filter((d) => !d.interactive).map((d) => `- ${d.id}: ${d.about}`).join("\n");
}

export function interactiveCatalogForPrompt(): string {
  return DIAGRAMS.filter((d) => d.interactive).map((d) => `- ${d.id}: ${d.about}`).join("\n");
}

/**
 * Picks interactive diagrams from a module title when the model suggested none that are valid.
 * Plain keyword rules, so the result is predictable and testable.
 */
export function defaultInteractiveFor(moduleTitle: string): string[] {
  const t = moduleTitle.toLowerCase();
  const out: string[] = [];
  const add = (id: string) => out.includes(id) || out.push(id);
  if (/safety|machine|simulator|control|panel|basics|introduction|getting started/.test(t)) {
    add("control-panel-explorer");
    add("analysis-screen-explorer");
  }
  if (/process|fundamental|overview|principle/.test(t)) add("gmaw-process-explorer");
  if (/gas|wire|transfer|electrode|consumable/.test(t)) add("transfer-mode-explorer");
  if (/technique|angle|travel|stick|ctwd|distance|manipulat/.test(t)) add("torch-angle-explorer");
  if (/setting|voltage|amperage|parameter|equipment|polarity|current/.test(t)) add("parameter-explorer");
  if (/defect|trouble|fault|porosity|spatter|discontinuit|quality/.test(t)) add("defect-diagnoser");
  if (/joint|position|pipe|plate/.test(t)) add("joint-position-explorer");
  if (out.length === 0) add("parameter-explorer");
  return out.slice(0, 2);
}

/** Valid interactive ids from the model, topped up from the module title when empty. */
export function cleanInteractiveIds(ids: string[] | undefined | null, moduleTitle: string): string[] {
  const valid = [...new Set((ids ?? []).filter(isInteractiveId))].slice(0, 2);
  return valid.length > 0 ? valid : defaultInteractiveFor(moduleTitle);
}
