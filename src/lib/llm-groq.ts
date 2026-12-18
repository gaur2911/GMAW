import { z, type ZodType } from "zod";
import { env } from "@/lib/env";
import { LLMError, type LlmCall } from "@/lib/llm";

/**
 * TEMPORARY: GROQ TEST SUPPORT. SERVER ONLY.
 *
 * Lets the app run against Groq while no Anthropic key is available. It is used only when
 * LLM_PROVIDER=groq. Anthropic stays the default and is untouched.
 *
 * TO REMOVE AFTER TESTING: delete this file and tests/llm-groq.test.ts, delete the lines marked
 * "TEMPORARY: GROQ" in src/lib/llm.ts, src/lib/env.ts, scripts/check-setup.ts,
 * scripts/ingest-reference-kb.ts and .env.example, and remove LLM_PROVIDER and GROQ_* from .env.local.
 *
 * How it differs from the Anthropic path:
 *  - Groq speaks the OpenAI chat format. We ask for JSON mode, put the JSON Schema in the prompt,
 *    then check the reply with the same Zod schema. One retry if the reply does not match.
 *  - No PDF input (the scanned-page OCR step is reported as a warning and skipped).
 *  - Images go to the vision model (GROQ_VISION_MODEL) whatever model the caller asked for.
 *  - No "refusal" stop reason and no effort setting.
 *  - Free-tier rate limits are low, so 429 and 5xx replies are retried with a short wait.
 */

type Usage = { input_tokens: number; output_tokens: number };
export type UsageRecorder = (call: LlmCall, model: string, usage?: Usage) => Promise<void>;

type Part = { type: "text"; text: string } | { type: "image_url"; image_url: { url: string } };
type Msg = { role: "system" | "user" | "assistant"; content: string | Part[] };

const MAX_ATTEMPTS = 4;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Chooses the model: the vision model when images are attached, never a Claude model name. */
function pickModel(call: LlmCall): string {
  if (call.images?.length) return env.groqVisionModel;
  const asked = call.model;
  return asked && !/^claude/i.test(asked) ? asked : env.model;
}

function buildMessages(call: LlmCall, system: string): Msg[] {
  const user: Part[] = [];
  for (const img of call.images ?? []) {
    user.push({ type: "image_url", image_url: { url: `data:${img.mediaType};base64,${img.data}` } });
  }
  user.push({ type: "text", text: call.user });
  return [
    { role: "system", content: system },
    ...(call.history ?? []).map((m): Msg => ({ role: m.role, content: m.content })),
    // Plain string when there is no image: the most widely accepted shape.
    { role: "user", content: user.length === 1 ? call.user : user },
  ];
}

interface ChatResult {
  text: string;
  usage?: Usage;
  truncated: boolean;
}

async function chat(call: LlmCall, model: string, system: string, json: boolean): Promise<ChatResult> {
  if (call.pdfs?.length) {
    throw new LLMError("config", "PDF input is not available with Groq (scanned-page reading is skipped).");
  }
  if (!process.env.GROQ_API_KEY) throw new LLMError("config", "GROQ_API_KEY is not set.");
  const body = {
    model,
    messages: buildMessages(call, system),
    max_completion_tokens: call.maxTokens ?? (json ? 8000 : 4000),
    temperature: json ? 0.2 : 0.4,
    ...(json ? { response_format: { type: "json_object" } } : {}),
  };

  let lastError = "";
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    let res: Response;
    try {
      res = await fetch(`${env.groqBaseUrl}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${env.groqKey}` },
        body: JSON.stringify(body),
      });
    } catch (e) {
      lastError = e instanceof Error ? e.message : String(e);
      if (attempt < MAX_ATTEMPTS) {
        await sleep(1000 * attempt);
        continue;
      }
      throw new LLMError("api", `Could not reach Groq: ${lastError}`);
    }

    if (res.status === 429 || res.status >= 500) {
      lastError = `Groq answered ${res.status}.`;
      if (attempt < MAX_ATTEMPTS) {
        const wait = Number(res.headers.get("retry-after"));
        await sleep(Math.min(Number.isFinite(wait) && wait > 0 ? wait * 1000 : 2000 * attempt, 20000));
        continue;
      }
      throw new LLMError("api", `${lastError} The free tier may be rate limited; wait a minute and try again.`);
    }
    if (!res.ok) {
      let msg = `Groq answered ${res.status}.`;
      try {
        const j = (await res.json()) as { error?: { message?: string } };
        if (j.error?.message) msg = j.error.message;
      } catch {
        /* keep the status message */
      }
      throw new LLMError("api", msg);
    }

    const j = (await res.json()) as {
      choices?: { message?: { content?: string | null }; finish_reason?: string }[];
      usage?: { prompt_tokens?: number; completion_tokens?: number };
    };
    const choice = j.choices?.[0];
    return {
      text: choice?.message?.content ?? "",
      usage: j.usage ? { input_tokens: j.usage.prompt_tokens ?? 0, output_tokens: j.usage.completion_tokens ?? 0 } : undefined,
      truncated: choice?.finish_reason === "length",
    };
  }
  throw new LLMError("api", lastError || "Groq request failed.");
}

/** Removes reasoning blocks and code fences some models wrap around JSON. */
function cleanReply(text: string): string {
  let t = text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
  const fenced = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenced) t = fenced[1].trim();
  return t;
}

function schemaText(schema: ZodType): string {
  try {
    const js = z.toJSONSchema(schema, { unrepresentable: "any" }) as Record<string, unknown>;
    delete js.$schema;
    return JSON.stringify(js);
  } catch {
    return "(schema unavailable: follow the field names used in the instructions)";
  }
}

export async function groqJson<S extends ZodType>(call: LlmCall, schema: S, record: UsageRecorder): Promise<z.infer<S>> {
  const model = pickModel(call);
  const system =
    `${call.system}\n\n` +
    `Reply with ONE JSON object and nothing else: no markdown, no commentary. ` +
    `It must satisfy this JSON Schema. Use null for anything you cannot read or do not know, and never invent values.\n` +
    schemaText(schema);

  let problem = "";
  for (let pass = 1; pass <= 2; pass++) {
    const callNow: LlmCall =
      pass === 1 ? call : { ...call, user: `${call.user}\n\nYour previous reply was not valid. ${problem} Reply again with only the JSON object.` };
    const r = await chat(callNow, model, system, true);
    await record(call, model, r.usage);
    if (r.truncated) throw new LLMError("truncated", "The model ran out of room before finishing.");
    try {
      return schema.parse(JSON.parse(cleanReply(r.text))) as z.infer<S>;
    } catch (e) {
      problem = e instanceof z.ZodError ? `It did not match the schema (${e.issues[0]?.path.join(".") || "root"}: ${e.issues[0]?.message}).` : "It was not valid JSON.";
    }
  }
  throw new LLMError("invalid", "The model reply did not match the expected format.");
}

export async function groqText(call: LlmCall, record: UsageRecorder): Promise<string> {
  const model = pickModel(call);
  const r = await chat(call, model, call.system, false);
  await record(call, model, r.usage);
  return r.text.replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
}
