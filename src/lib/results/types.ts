import { z } from "zod";

/**
 * Shape of the numbers read from the AT Weldsim "Analysis" screen.
 * Every field can be null: if the model cannot read something it must not guess.
 */

const num = z.number().nullable();
const bool = z.boolean().nullable();

export const ParamSchema = z.object({
  average: num.describe("average value shown for the parameter"),
  min: num.describe("lower end of the min-max range if shown"),
  max: num.describe("upper end of the min-max range if shown"),
  score: num.describe("score shown for the parameter"),
  failed: bool.describe("true when the parameter is shown in red (failed)"),
});

export const DefectSchema = z.object({
  flagged: bool.describe("true when a defect flag or cross is shown, false for a tick"),
  score: num,
});

export const ResultValuesSchema = z.object({
  pass_number: num,
  pass_total: num,
  exercise_type: z.string().nullable(),
  total_score: num.describe("total score out of 100"),
  summary: z.object({
    technique_score: num,
    settings_pass: bool,
    defects_pass: bool,
    bend_pass: bool,
  }),
  technique: z.object({
    work_angle: ParamSchema,
    travel_angle: ParamSchema,
    arc_length: ParamSchema.describe("Arc Length, or CTWD if that is the label shown"),
    travel_speed: ParamSchema,
    aim: ParamSchema,
  }),
  amperage: z.object({ value: num, score: num, failed: bool }),
  defects: z.object({ porosity: DefectSchema, spatter: DefectSchema, inclusion: DefectSchema }),
  other: z.array(z.object({ label: z.string(), value: z.string() })).describe("any other labelled value that is readable"),
});
export type ResultValues = z.infer<typeof ResultValuesSchema>;
export type ParamResult = z.infer<typeof ParamSchema>;

export const PARAM_KEYS = ["work_angle", "travel_angle", "arc_length", "travel_speed", "aim"] as const;
export type ParamKey = (typeof PARAM_KEYS)[number];

export const PARAM_LABELS: Record<ParamKey, string> = {
  work_angle: "Work angle",
  travel_angle: "Travel angle",
  arc_length: "Arc length",
  travel_speed: "Travel speed",
  aim: "Aim",
};

export const DEFECT_KEYS = ["porosity", "spatter", "inclusion"] as const;
export type DefectKey = (typeof DEFECT_KEYS)[number];

const emptyParam = (): ParamResult => ({ average: null, min: null, max: null, score: null, failed: null });

export function emptyValues(): ResultValues {
  return {
    pass_number: null,
    pass_total: null,
    exercise_type: null,
    total_score: null,
    summary: { technique_score: null, settings_pass: null, defects_pass: null, bend_pass: null },
    technique: {
      work_angle: emptyParam(),
      travel_angle: emptyParam(),
      arc_length: emptyParam(),
      travel_speed: emptyParam(),
      aim: emptyParam(),
    },
    amperage: { value: null, score: null, failed: null },
    defects: {
      porosity: { flagged: null, score: null },
      spatter: { flagged: null, score: null },
      inclusion: { flagged: null, score: null },
    },
    other: [],
  };
}

/** Fields that must be present and confidently read, or the student reviews them. */
export const REQUIRED_FIELDS = [
  "total_score",
  "technique.work_angle.score",
  "technique.travel_angle.score",
  "technique.arc_length.score",
  "technique.travel_speed.score",
  "technique.aim.score",
] as const;

export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}

export function setPath(obj: Record<string, unknown>, path: string, value: unknown): void {
  const keys = path.split(".");
  let cur: Record<string, unknown> = obj;
  for (const k of keys.slice(0, -1)) {
    if (typeof cur[k] !== "object" || cur[k] === null) cur[k] = {};
    cur = cur[k] as Record<string, unknown>;
  }
  cur[keys[keys.length - 1]] = value;
}

/** All leaf paths of a values object (used to compare raw and corrected values). */
export function leafPaths(obj: unknown, prefix = ""): string[] {
  if (obj === null || typeof obj !== "object") return [prefix];
  if (Array.isArray(obj)) return [prefix];
  return Object.entries(obj as Record<string, unknown>).flatMap(([k, v]) => leafPaths(v, prefix ? `${prefix}.${k}` : k));
}

/** Which leaf fields differ between what the model read and what the student confirmed. */
export function correctedFields(raw: ResultValues, final: ResultValues): string[] {
  const paths = new Set([...leafPaths(raw), ...leafPaths(final)].filter(Boolean));
  const changed: string[] = [];
  for (const p of paths) {
    if (JSON.stringify(getPath(raw, p) ?? null) !== JSON.stringify(getPath(final, p) ?? null)) changed.push(p);
  }
  return changed.sort();
}

/** Fields (from REQUIRED_FIELDS plus any with a confidence entry) that need the student's attention. */
export function fieldsNeedingReview(values: ResultValues, confidence: Record<string, number>, threshold: number): string[] {
  const out = new Set<string>();
  for (const f of REQUIRED_FIELDS) {
    const v = getPath(values, f);
    if (v === null || v === undefined) out.add(f);
    else if ((confidence[f] ?? 1) < threshold) out.add(f);
  }
  for (const [f, c] of Object.entries(confidence)) {
    if (c < threshold && getPath(values, f) != null) out.add(f);
  }
  return [...out];
}

/** One flat row of numbers per submission: handy for charts and CSV exports. */
export interface FlatResult {
  total_score: number | null;
  technique_score: number | null;
  settings_pass: boolean | null;
  defects_pass: boolean | null;
  bend_pass: boolean | null;
  amperage_value: number | null;
  amperage_score: number | null;
  [key: string]: number | boolean | null;
}

export function flatten(v: ResultValues): FlatResult {
  const flat: FlatResult = {
    total_score: v.total_score,
    technique_score: v.summary.technique_score,
    settings_pass: v.summary.settings_pass,
    defects_pass: v.summary.defects_pass,
    bend_pass: v.summary.bend_pass,
    amperage_value: v.amperage.value,
    amperage_score: v.amperage.score,
  };
  for (const k of PARAM_KEYS) {
    const p = v.technique[k];
    flat[`${k}_score`] = p.score;
    flat[`${k}_avg`] = p.average;
    flat[`${k}_min`] = p.min;
    flat[`${k}_max`] = p.max;
    flat[`${k}_failed`] = p.failed;
  }
  for (const k of DEFECT_KEYS) {
    flat[`${k}_flagged`] = v.defects[k].flagged;
    flat[`${k}_score`] = v.defects[k].score;
  }
  return flat;
}

/** Lowest-scoring technique parameter (the "single biggest weakness"). */
export function weakestParam(v: ResultValues): { key: ParamKey; score: number } | null {
  let best: { key: ParamKey; score: number } | null = null;
  for (const k of PARAM_KEYS) {
    const s = v.technique[k].score;
    if (s != null && (best === null || s < best.score)) best = { key: k, score: s };
  }
  return best;
}

/** Fills gaps in model output so every expected field exists. */
export function normalizeValues(partial: Partial<ResultValues> | null | undefined): ResultValues {
  const base = emptyValues();
  if (!partial) return base;
  const merged: ResultValues = {
    ...base,
    ...partial,
    summary: { ...base.summary, ...(partial.summary ?? {}) },
    technique: {
      work_angle: { ...base.technique.work_angle, ...(partial.technique?.work_angle ?? {}) },
      travel_angle: { ...base.technique.travel_angle, ...(partial.technique?.travel_angle ?? {}) },
      arc_length: { ...base.technique.arc_length, ...(partial.technique?.arc_length ?? {}) },
      travel_speed: { ...base.technique.travel_speed, ...(partial.technique?.travel_speed ?? {}) },
      aim: { ...base.technique.aim, ...(partial.technique?.aim ?? {}) },
    },
    amperage: { ...base.amperage, ...(partial.amperage ?? {}) },
    defects: {
      porosity: { ...base.defects.porosity, ...(partial.defects?.porosity ?? {}) },
      spatter: { ...base.defects.spatter, ...(partial.defects?.spatter ?? {}) },
      inclusion: { ...base.defects.inclusion, ...(partial.defects?.inclusion ?? {}) },
    },
    other: partial.other ?? [],
  };
  return merged;
}

/** Scores are 0 to 100. Clamp anything the model (or a typing error) pushes outside that. */
export function clampScores(v: ResultValues): ResultValues {
  const c = (n: number | null) => (n == null || Number.isNaN(n) ? null : Math.min(100, Math.max(0, n)));
  const out = structuredClone(v);
  out.total_score = c(out.total_score);
  out.summary.technique_score = c(out.summary.technique_score);
  for (const k of PARAM_KEYS) out.technique[k].score = c(out.technique[k].score);
  out.amperage.score = c(out.amperage.score);
  for (const k of DEFECT_KEYS) out.defects[k].score = c(out.defects[k].score);
  return out;
}
