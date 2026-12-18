import { PDFDocument } from "pdf-lib";
import mammoth from "mammoth";
import JSZip from "jszip";
import { llmText } from "@/lib/llm";
import type { RawPage } from "@/lib/ingest/chunk";

/**
 * Turns an uploaded file into pages of plain text.
 * Supported: PDF, DOCX, PPTX, TXT, MD.
 *
 * Scanned PDF pages (no text layer) are read with the vision model ("OCR fallback"),
 * ten pages at a time, up to MAX_OCR_PAGES per document to keep cost predictable.
 */

export interface Extracted {
  pages: RawPage[];
  pageCount: number | null;
  ocrPages: number;
  warnings: string[];
}

const MIN_CHARS_PER_PAGE = 40;
const OCR_BATCH = 10;
const MAX_OCR_PAGES = 60;

export const SUPPORTED_EXTENSIONS = ["pdf", "docx", "txt", "md", "pptx"] as const;

export function extensionOf(filename: string): string {
  return (filename.split(".").pop() || "").toLowerCase();
}

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

function htmlToMarkdown(html: string): string {
  return decodeEntities(
    html
      .replace(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi, (_, __, t) => `\n\n# ${t.replace(/<[^>]+>/g, "").trim()}\n\n`)
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<\/(p|div|tr|table|ul|ol)>/gi, "\n\n")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/t[dh]>/gi, " | ")
      .replace(/<[^>]+>/g, ""),
  );
}

async function extractPdf(buf: Buffer): Promise<Extracted> {
  const { getDocumentProxy, extractText } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(buf));
  const { totalPages, text } = await extractText(pdf, { mergePages: false });
  const pageTexts = (Array.isArray(text) ? text : [text]) as string[];

  const warnings: string[] = [];
  const pages: RawPage[] = pageTexts.map((t, i) => ({ page: i + 1, text: t }));

  // OCR fallback for pages without a text layer.
  const scanned = pages.filter((p) => p.text.replace(/\s+/g, "").length < MIN_CHARS_PER_PAGE).map((p) => p.page!);
  let ocrPages = 0;
  if (scanned.length > 0) {
    const targets = scanned.slice(0, MAX_OCR_PAGES);
    if (scanned.length > MAX_OCR_PAGES) {
      warnings.push(`${scanned.length - MAX_OCR_PAGES} scanned pages were skipped (OCR limit of ${MAX_OCR_PAGES} pages).`);
    }
    const src = await PDFDocument.load(buf, { ignoreEncryption: true });
    for (let i = 0; i < targets.length; i += OCR_BATCH) {
      const batch = targets.slice(i, i + OCR_BATCH);
      try {
        const out = await PDFDocument.create();
        const copied = await out.copyPages(src, batch.map((n) => n - 1));
        copied.forEach((p) => out.addPage(p));
        const bytes = await out.save();
        const reply = await llmText({
          purpose: "ocr",
          model: process.env.ANTHROPIC_FAST_MODEL || undefined,
          system:
            "You transcribe scanned document pages. Output only the text visible on each page, in reading order. " +
            "Do not summarise, translate or add comments. Mark headings with a leading '# '.",
          user:
            `This PDF has ${batch.length} page(s). Transcribe each page. ` +
            `Start each page with a line exactly like: === PAGE 1 === (numbering from 1 within this file).`,
          pdfs: [{ data: Buffer.from(bytes).toString("base64") }],
          maxTokens: 12000,
          effort: "low",
        });
        const parts = reply.split(/^=== PAGE (\d+) ===\s*$/m);
        for (let k = 1; k < parts.length; k += 2) {
          const local = Number(parts[k]);
          const pageNo = batch[local - 1];
          const target = pages.find((p) => p.page === pageNo);
          if (target && parts[k + 1]) {
            target.text = parts[k + 1].trim();
            ocrPages++;
          }
        }
      } catch (e) {
        warnings.push(`OCR failed for pages ${batch.join(", ")}: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  }
  return { pages, pageCount: totalPages, ocrPages, warnings };
}

async function extractDocx(buf: Buffer): Promise<Extracted> {
  const { value } = await mammoth.convertToHtml({ buffer: buf });
  return { pages: [{ page: null, text: htmlToMarkdown(value) }], pageCount: null, ocrPages: 0, warnings: [] };
}

async function extractPptx(buf: Buffer): Promise<Extracted> {
  const zip = await JSZip.loadAsync(buf);
  const slideFiles = Object.keys(zip.files)
    .filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f))
    .sort((a, b) => Number(a.match(/(\d+)\.xml/)![1]) - Number(b.match(/(\d+)\.xml/)![1]));
  const pages: RawPage[] = [];
  for (const [i, f] of slideFiles.entries()) {
    const xml = await zip.files[f].async("string");
    const paragraphs = [...xml.matchAll(/<a:p>([\s\S]*?)<\/a:p>/g)]
      .map((m) => [...m[1].matchAll(/<a:t[^>]*>([\s\S]*?)<\/a:t>/g)].map((t) => decodeEntities(t[1])).join(""))
      .filter((t) => t.trim());
    if (paragraphs.length === 0) continue;
    // The first line of a slide is normally its title.
    const [title, ...rest] = paragraphs;
    pages.push({ page: i + 1, text: `# ${title}\n\n${rest.join("\n\n")}` });
  }
  return { pages, pageCount: slideFiles.length, ocrPages: 0, warnings: [] };
}

export async function extractDocument(buf: Buffer, filename: string): Promise<Extracted> {
  const ext = extensionOf(filename);
  switch (ext) {
    case "pdf":
      return extractPdf(buf);
    case "docx":
      return extractDocx(buf);
    case "pptx":
      return extractPptx(buf);
    case "txt":
    case "md":
      return { pages: [{ page: null, text: buf.toString("utf8") }], pageCount: null, ocrPages: 0, warnings: [] };
    default:
      throw new Error(`Unsupported file type ".${ext}". Use PDF, DOCX, PPTX, TXT or MD.`);
  }
}
