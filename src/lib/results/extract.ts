import { z } from "zod";
import { llmJson, type LlmImage } from "@/lib/llm";
import { ResultValuesSchema, normalizeValues, clampScores, type ResultValues } from "@/lib/results/types";

/**
 * Reads the AT Weldsim "Analysis" screen from one or more photos or screenshots with the vision model.
 * The model must only report what it can read, give a confidence per field, and say when the picture
 * is not the Analysis screen at all.
 */

const ExtractionSchema = z.object({
  is_analysis_screen: z.boolean().describe("true only if the images show the AT Weldsim Analysis screen (graph view, scrolled view or 3D view)"),
  not_analysis_reason: z.string().nullable().describe("short reason if it is not the Analysis screen"),
  values: ResultValuesSchema,
  field_confidence: z
    .array(z.object({ field: z.string().describe("dotted path, for example technique.work_angle.score"), confidence: z.number().describe("0 to 1") }))
    .describe("one entry for every field you filled in"),
});

const SYSTEM = `You read photos and screenshots of the "Analysis" screen of the AT Weldsim augmented reality welding simulator, and return the numbers shown, exactly as they appear.

What the screen shows (the layout can vary a little):
- A pass selector (for example "Pass 1 of 1").
- A score block: the total Score out of 100, and four summary entries: Technique (a score), Settings, Defects and Bend test (each shown as a pass or fail tick or cross).
- Technical parameters, each with an average value, a min to max range, and a numerical score: Work Angle, Travel Angle, Arc Length (it may be labelled CTWD), Travel Speed and Aim.
- Amperage with a value and a score.
- Defects such as Porosity, Spatter and Inclusion, each with a tick or flag and a score.
- Values or scores shown in red mean "failed"; others are normal.
- Some pictures show only part of the screen (a scrolled view). Several pictures may belong to one result: combine them.

Rules:
- Report only what is clearly visible. Never guess or calculate a value. If a field is not visible or not readable, use null.
- Copy numbers exactly. Use plain numbers (no units, no percent signs).
- For tick or cross entries: pass true or false in the pass field; for a defect "flagged" is true when a flag or cross is shown and false when a tick is shown.
- failed is true only when the value is shown in red.
- Give one field_confidence entry (0 to 1) for every field you filled in. Use a low value when the photo is blurry, cropped, or glared.
- If the pictures do not show the AT Weldsim Analysis screen, set is_analysis_screen to false, explain briefly, and leave the values null.
- Put any other readable label and value in "other".`;

export interface Extraction {
  isAnalysisScreen: boolean;
  reason: string | null;
  values: ResultValues;
  confidence: Record<string, number>;
}

export async function extractResults(images: LlmImage[], studentId: string): Promise<Extraction> {
  const out = await llmJson(
    {
      purpose: "vision_extract",
      studentId,
      effort: "medium",
      maxTokens: 6000,
      system: SYSTEM,
      user: `Read the Analysis screen in ${images.length === 1 ? "this image" : `these ${images.length} images`} and fill in the result.`,
      images,
    },
    ExtractionSchema,
  );
  const confidence: Record<string, number> = {};
  for (const c of out.field_confidence) confidence[c.field] = Math.max(0, Math.min(1, c.confidence));
  return {
    isAnalysisScreen: out.is_analysis_screen,
    reason: out.not_analysis_reason,
    values: clampScores(normalizeValues(out.values)),
    confidence,
  };
}
