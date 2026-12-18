import { env } from "@/lib/env";

/**
 * Pluggable embedding provider. Pick one with EMBEDDING_PROVIDER:
 *   voyage : Voyage AI
 *   openai : any OpenAI-compatible /embeddings endpoint (set EMBEDDING_BASE_URL)
 *   none   : no embeddings; search falls back to keywords only
 *
 * The vector size must match the vector(N) column in the database (default 1024).
 */
export interface EmbeddingProvider {
  readonly name: string;
  readonly dimension: number;
  embed(texts: string[], inputType: "document" | "query"): Promise<number[][]>;
}

const BATCH = 32;

async function postJson(url: string, key: string, body: unknown): Promise<any> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`Embedding request failed (${res.status}): ${detail}`);
  }
  return res.json();
}

function check(vectors: number[][], dim: number) {
  for (const v of vectors) {
    if (v.length !== dim) {
      throw new Error(
        `Embedding size is ${v.length} but the database expects ${dim}. ` +
          `Change EMBEDDING_MODEL / EMBEDDING_DIM, or alter the vector column.`,
      );
    }
  }
}

function voyage(): EmbeddingProvider {
  const dim = env.embeddingDim;
  return {
    name: "voyage",
    dimension: dim,
    async embed(texts, inputType) {
      const out: number[][] = [];
      for (let i = 0; i < texts.length; i += BATCH) {
        const json = await postJson("https://api.voyageai.com/v1/embeddings", env.embeddingKey, {
          input: texts.slice(i, i + BATCH),
          model: env.embeddingModel,
          input_type: inputType,
        });
        out.push(...(json.data as { embedding: number[] }[]).map((d) => d.embedding));
      }
      check(out, dim);
      return out;
    },
  };
}

function openaiCompatible(): EmbeddingProvider {
  const dim = env.embeddingDim;
  const base = (env.embeddingBaseUrl || "https://api.openai.com/v1").replace(/\/$/, "");
  return {
    name: "openai",
    dimension: dim,
    async embed(texts) {
      const out: number[][] = [];
      for (let i = 0; i < texts.length; i += BATCH) {
        const body: Record<string, unknown> = { input: texts.slice(i, i + BATCH), model: env.embeddingModel };
        if (/text-embedding-3/.test(env.embeddingModel)) body.dimensions = dim; // lets OpenAI shrink the vector
        const json = await postJson(`${base}/embeddings`, env.embeddingKey, body);
        out.push(...(json.data as { embedding: number[] }[]).map((d) => d.embedding));
      }
      check(out, dim);
      return out;
    },
  };
}

export function getEmbeddingProvider(): EmbeddingProvider | null {
  switch (env.embeddingProvider) {
    case "none":
      return null;
    case "openai":
      return openaiCompatible();
    default:
      return voyage();
  }
}

/** Formats a vector for a pgvector column / RPC parameter. */
export function toPgVector(v: number[]): string {
  return `[${v.join(",")}]`;
}

/** Embeds one search query; returns null when embeddings are off or unavailable. */
export async function embedQuery(text: string): Promise<number[] | null> {
  const provider = getEmbeddingProvider();
  if (!provider) return null;
  try {
    const [v] = await provider.embed([text], "query");
    return v;
  } catch (e) {
    console.error("Query embedding failed, using keyword search only:", e instanceof Error ? e.message : e);
    return null;
  }
}
