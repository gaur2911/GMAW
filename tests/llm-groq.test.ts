import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { z } from "zod";

/**
 * TEMPORARY: GROQ. Tests the Groq path of the AI wrapper against a tiny local mock of the chat API
 * (no network, no key needed). Delete this file together with src/lib/llm-groq.ts after testing.
 */

let server: http.Server;
const requests: { headers: http.IncomingHttpHeaders; body: Record<string, unknown> }[] = [];
let mode: "ok" | "fenced" | "badThenGood" | "rateLimitThenGood" | "truncated" | "http400" = "ok";
let calls = 0;
const saved: Record<string, string | undefined> = {};

function reply(res: http.ServerResponse, body: unknown, status = 200, headers: Record<string, string> = {}) {
  res.writeHead(status, { "content-type": "application/json", ...headers });
  res.end(JSON.stringify(body));
}
const choice = (content: string, finish = "stop") => ({
  choices: [{ message: { role: "assistant", content }, finish_reason: finish }],
  usage: { prompt_tokens: 10, completion_tokens: 5 },
});
const GOOD = JSON.stringify({ answer: "hello", score: 3 });

beforeAll(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      requests.push({ headers: req.headers, body: JSON.parse(raw) });
      calls++;
      if (mode === "http400") return reply(res, { error: { message: "model not found" } }, 400);
      if (mode === "rateLimitThenGood" && calls === 1) return reply(res, { error: { message: "slow down" } }, 429, { "retry-after": "0.01" });
      if (mode === "badThenGood") return reply(res, choice(calls === 1 ? '{"answer":"x"}' : GOOD));
      if (mode === "fenced") return reply(res, choice("<think>planning</think>\n```json\n" + GOOD + "\n```"));
      if (mode === "truncated") return reply(res, choice('{"answer":', "length"));
      return reply(res, choice(GOOD));
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  for (const k of ["LLM_PROVIDER", "GROQ_API_KEY", "GROQ_BASE_URL", "GROQ_MODEL", "GROQ_VISION_MODEL"]) saved[k] = process.env[k];
  process.env.LLM_PROVIDER = "groq";
  process.env.GROQ_API_KEY = "test-groq-key";
  process.env.GROQ_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/openai/v1`;
  process.env.GROQ_MODEL = "test-text-model";
  process.env.GROQ_VISION_MODEL = "test-vision-model";
});

afterAll(() => {
  server.close();
  for (const [k, v] of Object.entries(saved)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
});

const Schema = z.object({ answer: z.string(), score: z.number() });
const start = (m: typeof mode) => {
  mode = m;
  calls = 0;
  requests.length = 0;
};

describe("llmJson with Groq", () => {
  it("asks for JSON mode with the schema in the prompt, sends the key, and parses the reply", async () => {
    start("ok");
    const { llmJson } = await import("@/lib/llm");
    const out = await llmJson({ purpose: "test", system: "sys", user: "hi", effort: "low" }, Schema);
    expect(out).toEqual({ answer: "hello", score: 3 });
    const { headers, body } = requests[0];
    expect(headers.authorization).toBe("Bearer test-groq-key");
    expect(body.model).toBe("test-text-model");
    expect(body.response_format).toEqual({ type: "json_object" });
    const msgs = body.messages as { role: string; content: string }[];
    expect(msgs[0].role).toBe("system");
    expect(msgs[0].content).toContain("JSON Schema");
    expect(msgs[0].content).toContain('"answer"');
    expect(msgs[msgs.length - 1]).toEqual({ role: "user", content: "hi" });
    expect(body.output_config).toBeUndefined();
  });

  it("sends images as data URLs and switches to the vision model", async () => {
    start("ok");
    const { llmJson } = await import("@/lib/llm");
    await llmJson({ purpose: "test", system: "s", user: "read", model: "claude-haiku-5-5", images: [{ mediaType: "image/jpeg", data: "AAAA" }] }, Schema);
    const body = requests[0].body as { model: string; messages: { content: { type: string; image_url?: { url: string } }[] }[] };
    expect(body.model).toBe("test-vision-model");
    const parts = body.messages[body.messages.length - 1].content;
    expect(parts[0].type).toBe("image_url");
    expect(parts[0].image_url?.url).toBe("data:image/jpeg;base64,AAAA");
    expect(parts[parts.length - 1].type).toBe("text");
  });

  it("never sends a Claude model name to Groq", async () => {
    start("ok");
    const { llmJson } = await import("@/lib/llm");
    await llmJson({ purpose: "test", system: "s", user: "u", model: "claude-opus-5-5" }, Schema);
    expect(requests[0].body.model).toBe("test-text-model");
  });

  it("removes reasoning blocks and code fences around the JSON", async () => {
    start("fenced");
    const { llmJson } = await import("@/lib/llm");
    expect(await llmJson({ purpose: "test", system: "s", user: "u" }, Schema)).toEqual({ answer: "hello", score: 3 });
  });

  it("asks once more when the first reply does not match the schema", async () => {
    start("badThenGood");
    const { llmJson } = await import("@/lib/llm");
    const out = await llmJson({ purpose: "test", system: "s", user: "u" }, Schema);
    expect(out.score).toBe(3);
    expect(requests.length).toBe(2);
    const second = requests[1].body.messages as { content: string }[];
    expect(second[second.length - 1].content).toContain("previous reply was not valid");
  });

  it("waits and retries after a rate-limit reply", async () => {
    start("rateLimitThenGood");
    const { llmJson } = await import("@/lib/llm");
    expect((await llmJson({ purpose: "test", system: "s", user: "u" }, Schema)).answer).toBe("hello");
    expect(requests.length).toBe(2);
  });

  it("raises a truncation error when the model runs out of room", async () => {
    start("truncated");
    const { llmJson } = await import("@/lib/llm");
    await expect(llmJson({ purpose: "test", system: "s", user: "u" }, Schema)).rejects.toMatchObject({ kind: "truncated" });
  });

  it("reports Groq's own error message", async () => {
    start("http400");
    const { llmJson } = await import("@/lib/llm");
    await expect(llmJson({ purpose: "test", system: "s", user: "u" }, Schema)).rejects.toMatchObject({ kind: "api", message: "model not found" });
  });

  it("says plainly that PDF input is not available", async () => {
    start("ok");
    const { llmText } = await import("@/lib/llm");
    await expect(llmText({ purpose: "ocr", system: "s", user: "u", pdfs: [{ data: "AAAA" }] })).rejects.toMatchObject({ kind: "config" });
    expect(requests.length).toBe(0);
  });
});

describe("llmText with Groq", () => {
  it("returns plain text without JSON mode", async () => {
    start("ok");
    const { llmText } = await import("@/lib/llm");
    const text = await llmText({ purpose: "test", system: "s", user: "u" });
    expect(text).toBe(GOOD);
    expect(requests[0].body.response_format).toBeUndefined();
  });
});
