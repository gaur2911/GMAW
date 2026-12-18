/**
 * Heading-aware chunking.
 *
 * Text is split into paragraphs under their nearest heading, then paragraphs are packed into
 * chunks of roughly 500 to 800 tokens, with a small overlap between neighbouring chunks so a
 * sentence cut at a boundary can still be found. A token is estimated as 4 characters.
 */

export interface RawPage {
  page: number | null;
  text: string;
}

export interface Chunk {
  index: number;
  content: string;
  sectionTitle: string | null;
  page: number | null;
  tokenEstimate: number;
}

export interface ChunkOptions {
  /** Chunks are packed up to maxTokens. A section shorter than about 90 percent of minTokens is merged into the next one. */
  minTokens?: number;
  maxTokens?: number;
  overlapTokens?: number;
}

export const estimateTokens = (s: string) => Math.ceil(s.length / 4);

/** Best-effort heading detection for text pulled out of PDFs, Word and slides. */
export function headingOf(line: string): string | null {
  const t = line.trim();
  if (!t) return null;
  const md = /^#{1,6}\s+(.+)$/.exec(t);
  if (md) return md[1].trim();
  if (t.length > 90 || /[.!?;,]$/.test(t)) return null;
  const words = t.split(/\s+/);
  if (words.length > 12) return null;
  if (/^(?:chapter|section|unit|part)\s+\d+/i.test(t)) return t;
  if (/^\d+(?:\.\d+){0,3}\s+[A-Z][^.]{2,}$/.test(t)) return t; // "2.1 Shielding gas"
  const letters = t.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 4 && t === t.toUpperCase()) return t; // ALL CAPS
  return null;
}

interface Para {
  text: string;
  page: number | null;
  heading: string | null;
}

function toParagraphs(pages: RawPage[]): Para[] {
  const out: Para[] = [];
  let heading: string | null = null;
  for (const p of pages) {
    let buf: string[] = [];
    const flush = () => {
      const text = buf.join(" ").replace(/\s+/g, " ").trim();
      if (text) out.push({ text, page: p.page, heading });
      buf = [];
    };
    for (const raw of p.text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line) {
        flush();
        continue;
      }
      const h = headingOf(line);
      if (h) {
        flush();
        heading = h;
        continue;
      }
      buf.push(line);
    }
    flush();
  }
  return out;
}

/** Splits one oversized paragraph on sentence boundaries so no piece exceeds maxChars. */
function splitLong(text: string, maxChars: number): string[] {
  if (text.length <= maxChars) return [text];
  const sentences = text.split(/(?<=[.!?])\s+/);
  const parts: string[] = [];
  let cur = "";
  for (const s of sentences) {
    if (s.length > maxChars) {
      if (cur) parts.push(cur);
      cur = "";
      for (let i = 0; i < s.length; i += maxChars) parts.push(s.slice(i, i + maxChars));
      continue;
    }
    if ((cur + " " + s).length > maxChars) {
      parts.push(cur);
      cur = s;
    } else {
      cur = cur ? cur + " " + s : s;
    }
  }
  if (cur) parts.push(cur);
  return parts;
}

export function chunkPages(pages: RawPage[], opts: ChunkOptions = {}): Chunk[] {
  const maxChars = (opts.maxTokens ?? 800) * 4;
  const overlapChars = (opts.overlapTokens ?? 80) * 4;
  const tinySection = (opts.minTokens ?? 500) * 4 * 0.9;

  // Paragraph pieces leave room for the overlap so a finished chunk never exceeds maxTokens.
  const paras = toParagraphs(pages).flatMap((p) =>
    splitLong(p.text, maxChars - overlapChars).map((t) => ({ ...p, text: t })),
  );
  const chunks: Chunk[] = [];

  let buf = "";
  let bufHeading: string | null = null;
  let lastHeading: string | null = null; // heading of the last section merged into this chunk
  let bufPage: number | null = null;

  const emit = (carryOverlap: boolean) => {
    const content = buf.trim();
    if (!content) return;
    chunks.push({
      index: chunks.length,
      content: bufHeading ? `${bufHeading}\n${content}` : content,
      sectionTitle: bufHeading,
      page: bufPage,
      tokenEstimate: estimateTokens(content),
    });
    if (carryOverlap && overlapChars > 0) {
      const tail = content.slice(-overlapChars);
      const cut = tail.indexOf(" ");
      buf = cut > 0 ? tail.slice(cut + 1) : tail;
    } else {
      buf = "";
    }
  };

  for (const p of paras) {
    if (bufHeading !== p.heading && buf.length >= tinySection) {
      emit(false); // new section: start a fresh chunk (no overlap across sections)
    }
    if (!buf) {
      bufHeading = p.heading;
      lastHeading = p.heading;
      bufPage = p.page;
    } else if (bufHeading !== p.heading) {
      lastHeading = p.heading ?? lastHeading; // short section merged into this chunk
    }
    if (buf && (buf + " " + p.text).length > maxChars) {
      emit(true);
      bufPage = p.page;
    }
    buf = buf ? buf + " " + p.text : p.text;
  }
  emit(false);
  return chunks;
}
