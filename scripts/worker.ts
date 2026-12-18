/**
 * Runs the background job queue from the command line (document ingestion and course generation).
 *
 *   npm run worker
 *
 * Use this for local work, or on any always-on machine. On Vercel the jobs are started by the
 * requests that create them and by the Knowledge Base page, so this is optional there.
 */
import "./_env";
import { need } from "./_env";
need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY");

import { runWorkerTick } from "../src/lib/jobs";

async function main() {
  console.log("Worker started. Press Ctrl+C to stop.");
  for (;;) {
    try {
      const { ran } = await runWorkerTick(120_000);
      if (ran > 0) console.log(`${new Date().toLocaleTimeString()}: processed ${ran} job step(s)`);
    } catch (e) {
      console.error("Worker error:", e instanceof Error ? e.message : e);
    }
    await new Promise((r) => setTimeout(r, 5000));
  }
}

main();
