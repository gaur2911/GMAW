import { describe, expect, it } from "vitest";
import { chunkPages, headingOf, estimateTokens } from "@/lib/ingest/chunk";

const sentence = "Gas metal arc welding feeds a continuous wire electrode through the torch while shielding gas protects the weld pool. ";

describe("headingOf", () => {
  it("detects markdown, numbered and all-caps headings", () => {
    expect(headingOf("# Shielding gas")).toBe("Shielding gas");
    expect(headingOf("2.1 Metal transfer modes")).toBe("2.1 Metal transfer modes");
    expect(headingOf("WELD DEFECTS AND CAUSES")).toBe("WELD DEFECTS AND CAUSES");
    expect(headingOf("This is a normal sentence about welding.")).toBeNull();
  });
});

describe("chunkPages", () => {
  const long = sentence.repeat(120); // about 3700 tokens
  const pages = [
    { page: 1, text: `# Process basics\n\n${long}\n\n# Defects\n\n${sentence.repeat(30)}` },
    { page: 2, text: `More about defects.\n\n${sentence.repeat(40)}` },
  ];
  const chunks = chunkPages(pages);

  it("keeps chunks within the token limit", () => {
    expect(chunks.length).toBeGreaterThan(3);
    for (const c of chunks) expect(estimateTokens(c.content)).toBeLessThanOrEqual(860);
  });

  it("keeps section titles and page numbers", () => {
    expect(chunks[0].sectionTitle).toBe("Process basics");
    expect(chunks[0].page).toBe(1);
    expect(chunks.some((c) => c.sectionTitle === "Defects")).toBe(true);
  });

  it("numbers chunks in order and overlaps neighbours inside a section", () => {
    chunks.forEach((c, i) => expect(c.index).toBe(i));
    const a = chunks[0].content;
    const b = chunks[1].content;
    const tail = a.slice(-120).trim().split(" ").slice(-4).join(" ");
    expect(b.includes(tail)).toBe(true);
  });

  it("returns nothing for empty input", () => {
    expect(chunkPages([{ page: 1, text: "   \n\n " }])).toEqual([]);
  });
});
