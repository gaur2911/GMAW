import { admin } from "@/lib/supabase/admin";
import { embedQuery, toPgVector } from "@/lib/embeddings";

/**
 * Hybrid retrieval over the teacher's knowledge base.
 *   1. Vector search and Postgres full-text search run inside the database (hybrid_search),
 *      merged with Reciprocal Rank Fusion.
 *   2. A light re-rank here favours passages whose section title shares words with the query.
 * Hidden documents and administrator-only chunks are never returned.
 */

export interface Passage {
  chunk_id: string;
  document_id: string;
  content: string;
  section_title: string | null;
  page: number | null;
  score: number;
}

const STOP = new Set(["the", "and", "for", "with", "what", "how", "why", "does", "this", "that", "when", "from", "are", "can", "you", "your", "about", "into", "have", "has", "which", "should"]);

function terms(s: string): string[] {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP.has(w));
}

/** Small boost for section-title matches (RRF scores are about 0.01 to 0.03). */
export function rerank(query: string, passages: Passage[]): Passage[] {
  const q = new Set(terms(query));
  return passages
    .map((p) => {
      const hits = terms(p.section_title ?? "").filter((t) => q.has(t)).length;
      return { ...p, score: p.score + Math.min(hits, 3) * 0.004 };
    })
    .sort((a, b) => b.score - a.score);
}

/** `docIds` limits the search to those documents (used to write a lesson from one document only). */
export async function retrieve(query: string, k = 8, docIds?: string[]): Promise<Passage[]> {
  const embedding = await embedQuery(query);
  const { data, error } = await admin().rpc("hybrid_search", {
    query_text: query,
    query_embedding: embedding ? toPgVector(embedding) : null,
    match_count: k,
    doc_ids: docIds && docIds.length > 0 ? docIds : null,
  });
  if (error) throw new Error(`Search failed: ${error.message}`);
  return rerank(query, (data ?? []) as Passage[]).slice(0, k);
}

/** Several queries, merged and de-duplicated, best passages first. */
export async function retrieveMany(queries: string[], perQuery = 6, limit = 14, docIds?: string[]): Promise<Passage[]> {
  const best = new Map<string, Passage>();
  for (const q of queries) {
    for (const p of await retrieve(q, perQuery, docIds)) {
      const prev = best.get(p.chunk_id);
      if (!prev || p.score > prev.score) best.set(p.chunk_id, p);
    }
  }
  return [...best.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

/** Formats passages for a prompt. Labels (P1, P2 ...) are for the model only and must never be shown to students. */
export function formatPassages(passages: Passage[]): string {
  return passages.map((p, i) => `[P${i + 1}] ${p.section_title ? `(${p.section_title}) ` : ""}${p.content}`).join("\n\n");
}
