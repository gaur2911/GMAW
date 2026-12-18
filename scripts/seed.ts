/**
 * Creates a demo teacher and 3 demo students.
 *
 *   npm run seed                    (demo accounts only)
 *   npm run seed -- --sample-course (also installs a tiny hand-written sample course, no AI needed)
 *
 * Passwords are random. They are written to credentials-demo.csv in the project folder
 * (this file is git-ignored). Demo students are marked as having consented so you can try the app straight away.
 */
import { need } from "./_env";
need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY");

import fs from "node:fs";
import path from "node:path";
import { admin } from "../src/lib/supabase/admin";
import { createStudent, generatePassword } from "../src/lib/students";
import { insertSampleCourse } from "./sample-course";

const TEACHER_EMAIL = "demo.teacher@example.com";

async function main() {
  const db = admin();
  const lines = ["Role,Username,Password"];

  // Demo teacher
  const teacherPassword = generatePassword() + "-demo";
  const t = await db.auth.admin.createUser({ email: TEACHER_EMAIL, password: teacherPassword, email_confirm: true });
  if (t.data.user) {
    await db.from("profiles").upsert({ id: t.data.user.id, role: "teacher", display_name: "Demo Teacher", username: TEACHER_EMAIL, must_change_password: false });
    lines.push(`Teacher,${TEACHER_EMAIL},${teacherPassword}`);
    console.log(`Created demo teacher ${TEACHER_EMAIL}`);
  } else {
    console.log(`Demo teacher already exists (${t.error?.message}). Its password is unchanged.`);
  }

  // Three demo students
  for (const [i, name] of ["Demo Student One", "Demo Student Two", "Demo Student Three"].entries()) {
    const roll = `DEMO00${i + 1}`;
    try {
      const s = await createStudent({ full_name: name, roll_number: roll, batch: "Demo" });
      await db.from("students").update({ consented_at: new Date().toISOString(), profile_data: { year: "3", welding_experience: "none", ar_vr_experience: "none", gaming_hours: "1-5" } }).eq("id", s.id);
      await db.from("profiles").update({ must_change_password: false }).eq("id", s.id);
      lines.push(`Student,${roll},${s.password}`);
      console.log(`Created demo student ${roll} (${s.research_id})`);
    } catch (e) {
      console.log(`Skipped ${roll}: ${e instanceof Error ? e.message : e}`);
    }
  }

  if (process.argv.includes("--sample-course")) {
    await insertSampleCourse();
    console.log("Installed the sample course (hand-written, for testing only).");
  }

  if (lines.length > 1) {
    const file = path.join(process.cwd(), "credentials-demo.csv");
    fs.writeFileSync(file, lines.join("\n") + "\n");
    console.log(`\nLogin details were written to ${file}`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
