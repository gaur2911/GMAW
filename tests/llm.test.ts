import { afterAll, beforeAll, describe, expect, it } from "vitest";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { z } from "zod";

/**
 * Tests the Anthropic wrapper against a tiny local mock of the Messages API (no network, no key needed).
 * They prove the request shape (structured output, no temperature) and the handling of refusals and
 * models that reject the effort setting.
 */

let server: http.Server;
const requests: Record<string, unknown>[] = [];
let mode: "ok" | "refusal" | "effort400" | "truncated" = "ok";

function reply(res: http.ServerResponse, body: unknown, status = 200) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

beforeAll(async () => {
  server = http.createServer((req, res) => {
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      const body = JSON.parse(raw);
      requests.push(body);
      if (mode === "effort400" && body.output_config?.effort) {
        return reply(res, { type: "error", error: { type: "invalid_request_error", message: "effort is not supported for this model" } }, 400);
      }
      const base = { id: "msg_test", type: "message", role: "assistant", model: body.model, stop_sequence: null, usage: { input_tokens: 12, output_tokens: 7 } };
      if (mode === "refusal") return reply(res, { ...base, content: [], stop_reason: "refusal", stop_details: { type: "refusal", category: null, explanation: "test" } });
      if (mode === "truncated") return reply(res, { ...base, content: [{ type: "text", text: '{"answer":' }], stop_reason: "max_tokens" });
      return reply(res, { ...base, content: [{ type: "text", text: JSON.stringify({ answer: "hello", score: 3 }) }], stop_reason: "end_turn" });
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  process.env.ANTHROPIC_BASE_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  process.env.ANTHROPIC_API_KEY = "test-key";
});

afterAll(() => server.close());

const Schema = z.object({ answer: z.string(), score: z.number() });

describe("llmJson", () => {
  it("asks for structured output, never sets temperature, and returns the parsed object", async () => {
    mode = "ok";
    const { llmJson } = await import("@/lib/llm");
    requests.length = 0;
    const out = await llmJson({ purpose: "test", system: "sys", user: "hi", effort: "low" }, Schema);
    expect(out).toEqual({ answer: "hello", score: 3 });
    const body = requests[0] as { temperature?: unknown; output_config?: { format?: { type: string }; effort?: string }; tool_choice?: unknown };
    expect(body.temperature).toBeUndefined();
    expect(body.tool_choice).toBeUndefined();
    expect(body.output_config?.format?.type).toBe("json_schema");
    expect(body.output_config?.effort).toBe("low");
  });

  it("sends images as base64 blocks", async () => {
    mode = "ok";
    const { llmJson } = await import("@/lib/llm");
    requests.length = 0;
    await llmJson({ purpose: "test", system: "s", user: "read", images: [{ mediaType: "image/jpeg", data: "AAAA" }] }, Schema);
    const content = (requests[0] as { messages: { content: { type: string }[] }[] }).messages[0].content;
    expect(content[0].type).toBe("image");
    expect(content[content.length - 1].type).toBe("text");
  });

  it("raises a refusal error instead of returning data", async () => {
    mode = "refusal";
    const { llmJson, LLMError } = await import("@/lib/llm");
    await expect(llmJson({ purpose: "test", system: "s", user: "u" }, Schema)).rejects.toMatchObject({ kind: "refusal" });
    expect(LLMError).toBeDefined();
  });

  it("raises a truncation error when the model runs out of room", async () => {
    mode = "truncated";
    const { llmJson } = await import("@/lib/llm");
    await expect(llmJson({ purpose: "test", system: "s", user: "u" }, Schema)).rejects.toMatchObject({ kind: "truncated" });
  });

  it("retries without the effort setting when a model rejects it", async () => {
    mode = "effort400";
    const { llmJson } = await import("@/lib/llm");
    requests.length = 0;
    const out = await llmJson({ purpose: "test", system: "s", user: "u", effort: "medium" }, Schema);
    expect(out.answer).toBe("hello");
    expect(requests.length).toBe(2);
    expect((requests[1] as { output_config?: { effort?: string } }).output_config?.effort).toBeUndefined();
  });
});
