/**
 * Checks that the project is ready to build the course, WITHOUT printing any secret:
 *   - which settings are filled in (yes or no only)
 *   - whether the database has every migration this version needs
 *
 *   npm run check:setup
 */
import "./_env";
import { admin } from "../src/lib/supabase/admin";

async function main() {
  const set = (n: string) => (process.env[n] ? "set" : "MISSING");
  console.log("Settings:");
  for (const n of ["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "ANTHROPIC_API_KEY", "EMBEDDING_PROVIDER", "EMBEDDING_API_KEY", "EMBEDDING_MODEL"]) console.log(`  ${n.padEnd(28)} ${set(n)}`);
  console.log(`  ${"ANTHROPIC_MODEL".padEnd(28)} ${process.env.ANTHROPIC_MODEL || "(default)"}`);
  if ((process.env.LLM_PROVIDER || "").toLowerCase() === "groq") { // TEMPORARY: GROQ
    console.log(`  ${"LLM_PROVIDER".padEnd(28)} groq (testing mode; Anthropic is not used)`);
    for (const n of ["GROQ_API_KEY", "GROQ_MODEL", "GROQ_VISION_MODEL"]) console.log(`  ${n.padEnd(28)} ${n === "GROQ_API_KEY" ? set(n) : process.env[n] || "(default)"}`);
  } // END TEMPORARY: GROQ
  if (process.env.EMBEDDING_PROVIDER === "none") console.log("  Embeddings are off: search will use keywords only.");

  const db = admin();
  const probes: [string, string, string][] = [
    ["0001-0004 tables", "documents", "id"],
    ["0005 lesson extras", "theory_items", "data"],
    ["0005 module diagrams", "modules", "interactive_ids"],
    ["0006 default course (documents)", "documents", "is_core"],
    ["0006 default course (modules)", "modules", "origin"],
  ];
  console.log("\nDatabase:");
  let missing = 0;
  for (const [label, table, col] of probes) {
    const { error } = await db.from(table).select(col).limit(1);
    if (error) missing++;
    console.log(`  ${label.padEnd(34)} ${error ? "NOT READY" : "ok"}`);
  }
  console.log(missing ? "\nSome migrations are missing. Run the files in supabase/migrations in order in the Supabase SQL Editor." : "\nDatabase is ready.");
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
