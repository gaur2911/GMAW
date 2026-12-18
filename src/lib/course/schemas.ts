import { z } from "zod";

/**
 * Shapes of everything the course generator asks the model for.
 * Kept free of numeric limits (the API schema subset does not allow them);
 * ranges are enforced in code after the reply arrives.
 */

export const BLOOM = ["remember", "understand", "apply", "analyse", "evaluate", "create"] as const;
export const DIFFICULTY = ["easy", "medium", "hard"] as const;

export const OutlineSchema = z.object({
  modules: z.array(
    z.object({
      slug: z.string().describe("short kebab-case id, for example shielding-gas-and-wire"),
      title: z.string(),
      summary: z.string(),
      objectives: z.array(z.string()),
      interactive_ids: z.array(z.string()).describe("1 or 2 interactive diagram ids from the catalogue that best fit this module"),
      units: z.array(
        z.object({
          slug: z.string(),
          title: z.string(),
          summary: z.string(),
          objectives: z.array(z.string()),
          search_queries: z.array(z.string()).describe("2 to 4 plain-language search queries that find this unit's material"),
        }),
      ),
    }),
  ),
});
export type Outline = z.infer<typeof OutlineSchema>;

const OptionSchemaEarly = z.object({ id: z.string(), text: z.string() });

export const InfographicSchema = z.object({
  kind: z.enum(["none", "steps", "comparison", "key_facts", "cause_effect", "checklist", "range"]),
  title: z.string(),
  items: z.array(z.object({ label: z.string(), detail: z.string() })),
});

export const CheckSchema = z.object({
  question: z.string(),
  options: z.array(OptionSchemaEarly),
  correct_id: z.string(),
  explanation: z.string(),
});

export const LessonSchema = z.object({
  sections: z.array(
    z.object({
      heading: z.string(),
      key_idea: z.string().describe("one sentence: the thing to remember from this section"),
      body_md: z.string().describe("Markdown. Short paragraphs and bullets. A Markdown table is welcome where it compares things. No images, no links, no headings."),
      infographic: InfographicSchema.describe("kind none when no infographic helps"),
      diagram_ids: z.array(z.string()).describe("ids from the diagram catalogue that help here, or an empty list"),
      check: CheckSchema.describe("one multiple-choice question that tests this section"),
    }),
  ),
  worked_example: z.object({
    heading: z.string(),
    scenario: z.string().describe("two or three sentences describing a realistic situation"),
    steps: z.array(z.string()).describe("3 to 6 short steps that work through the situation"),
    takeaway: z.string(),
  }),
  common_mistakes: z.array(z.object({ mistake: z.string(), fix: z.string() })),
});
export type Lesson = z.infer<typeof LessonSchema>;

const OptionSchema = z.object({ id: z.string(), text: z.string() });

export const QuestionSchema = z.object({
  type: z.enum(["single", "multiple"]),
  stem: z.string(),
  options: z.array(OptionSchema),
  correct_ids: z.array(z.string()),
  explanation: z.string().describe("Why the right answer is right and the common wrong choices are wrong"),
  topic_tag: z.string().describe("short topic label, for example arc-length"),
  misconception_tag: z.string().nullable(),
  difficulty: z.enum(DIFFICULTY),
  bloom_level: z.enum(BLOOM),
});
export type GeneratedQuestion = z.infer<typeof QuestionSchema>;

export const QuizSchema = z.object({ questions: z.array(QuestionSchema) });

export const ExerciseSchema = z.object({
  title: z.string(),
  objective: z.string(),
  setup: z.object({
    joint: z.string(),
    position: z.string(),
    material: z.string(),
    thickness: z.string(),
    filler: z.string(),
    gas: z.string(),
    difficulty_level: z.string(),
    number_of_passes: z.string(),
  }),
  targets: z.array(z.object({ parameter: z.string(), target: z.string() })),
  machine_steps: z.array(z.string()),
  analysis_checklist: z.array(z.string()),
});
export type GeneratedExercise = z.infer<typeof ExerciseSchema>;

export const FourTierSchema = z.object({
  items: z.array(
    z.object({
      form: z.enum(["A", "B"]),
      pair_key: z.string().describe("the A and B item testing the same misconception share the same pair_key"),
      stem: z.string(),
      options: z.array(OptionSchema),
      correct_id: z.string(),
      reason_options: z.array(OptionSchema),
      correct_reason_id: z.string(),
      misconception_note: z.string().describe("the misconception the wrong answers or reasons reveal"),
      misconception_tag: z.string(),
      topic_tag: z.string(),
      explanation: z.string(),
      difficulty: z.enum(DIFFICULTY),
      bloom_level: z.enum(BLOOM),
    }),
  ),
});

export const TestBankSchema = z.object({
  items: z.array(
    QuestionSchema.extend({
      form: z.enum(["A", "B"]),
      pair_key: z.string().describe("the A and B item testing the same idea share the same pair_key"),
    }),
  ),
});

export const VerifySchema = z.object({
  verdicts: z.array(
    z.object({
      id: z.string(),
      supported: z.boolean(),
      fixed: z.string().nullable().describe("replacement text using only supported facts, or null"),
    }),
  ),
});
export type Verdict = z.infer<typeof VerifySchema>["verdicts"][number];
