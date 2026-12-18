/**
 * Offline check of the ingestion steps on the reference files (no database, no network, no API keys):
 * text extraction, credential removal and chunking.
 *
 *   npm run check:kb
 *
 * Prints, per file: pages, chunks, token sizes, admin-only chunks, secrets removed, and
 * confirms that the administrator password does not survive in any chunk.
 */
import "./_env";
import fs from "node:fs";
import path from "node:path";
import { extractDocument, SUPPORTED_EXTENSIONS, extensionOf } from "../src/lib/ingest/extract";
import { chunkPages } from "../src/lib/ingest/chunk";
import { isAdminOnly, redactCredentials } from "../src/lib/ingest/redact";

// Without an API key the OCR fallback cannot run; pages with no text are then simply skipped.
async function main() {
  const dir = path.join(process.cwd(), "reference-kb");
  const files = fs.readdirSync(dir).filter((f) => (SUPPORTED_EXTENSIONS as readonly string[]).includes(extensionOf(f)));
  let leaked = false;
  for (const name of files) {
    const buf = fs.readFileSync(path.join(dir, name));
    const ex = await extractDocument(buf, name);
    let secrets = 0;
    const pages = ex.pages.map((p) => {
      const r = redactCredentials(p.text);
      secrets += r.count;
      return { ...p, text: r.text };
    });
    const chunks = chunkPages(pages);
    const sizes = chunks.map((c) => c.tokenEstimate);
    const admin = chunks.filter((c) => isAdminOnly(c.content, c.sectionTitle)).length;
    const withTitle = chunks.filter((c) => c.sectionTitle).length;
    if (chunks.some((c) => /password\s*\(?1111/i.test(c.content))) leaked = true;
    console.log(
      `${name}\n  pages: ${ex.pageCount ?? "-"}  chunks: ${chunks.length}  tokens min/avg/max: ${Math.min(...sizes)}/${Math.round(sizes.reduce((a, b) => a + b, 0) / sizes.length)}/${Math.max(...sizes)}  with section title: ${withTitle}  admin-only: ${admin}  secrets removed: ${secrets}${ex.warnings.length ? `\n  warnings: ${ex.warnings.join(" | ")}` : ""}`,
    );
  }
  console.log(leaked ? "\nFAIL: the administrator password survived in a chunk." : "\nPASS: the administrator password is not present in any chunk.");
  process.exit(leaked ? 1 : 0);
}

main();
