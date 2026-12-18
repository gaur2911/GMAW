/**
 * Times the database and login calls a page load makes, so slow spots are easy to see.
 *
 *   npm run timing
 *
 * It only reads. Numbers are milliseconds for ONE call from this computer to your Supabase project.
 */
import { need } from "./_env";
need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY");

import { admin } from "../src/lib/supabase/admin";
import { getCourse, getActiveVersion } from "../src/lib/progress";
import { getSettings } from "../src/lib/settings";

async function time<T>(label: string, fn: () => Promise<T>, runs = 3) {
  const times: number[] = [];
  for (let i = 0; i < runs; i++) {
    const t0 = performance.now();
    await fn();
    times.push(Math.round(performance.now() - t0));
  }
  console.log(`${label.padEnd(46)} ${times.map((t) => `${t} ms`).join("   ")}`);
}

async function main() {
  const db = admin();
  console.log("Each line shows 3 runs (the first includes connection set-up).\n");
  await time("one simple database query", async () => void (await db.from("app_settings").select("key").limit(1)));
  await time("login service call (getUser with a bad token)", async () => void (await db.auth.getUser("not-a-real-token")));
  const id = "00000000-0000-0000-0000-000000000000";
  await time("OLD: profile, then student (2 calls in a row)", async () => {
    await db.from("profiles").select("*").eq("id", id).maybeSingle();
    await db.from("students").select("*").eq("id", id).maybeSingle();
  });
  await time("NEW: profile and student in ONE call", async () => void (await db.from("profiles").select("*, students(*)").eq("id", id).maybeSingle()));
  await time("getActiveVersion", async () => void (await getActiveVersion()));
  await time("getCourse (first run reads, then cached 45 s)", async () => void (await getCourse(null)), 4);
  await time("getSettings (forced)", async () => void (await getSettings(true)));
}

main().then(() => process.exit(0));
