/**
 * Creates the first teacher account and prepares the database.
 *
 *   npm run bootstrap
 *
 * Needs in .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY,
 * TEACHER_BOOTSTRAP_EMAIL, TEACHER_BOOTSTRAP_PASSWORD.
 * Safe to run again: an existing teacher is kept as it is.
 */
import { need } from "./_env";
need("NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "TEACHER_BOOTSTRAP_EMAIL", "TEACHER_BOOTSTRAP_PASSWORD");

import { admin } from "../src/lib/supabase/admin";
import { SURVEYS } from "../src/lib/surveys/definitions";

async function main() {
  const db = admin();
  const email = process.env.TEACHER_BOOTSTRAP_EMAIL!.trim().toLowerCase();
  const password = process.env.TEACHER_BOOTSTRAP_PASSWORD!;
  if (password.length < 8) {
    console.error("TEACHER_BOOTSTRAP_PASSWORD must have at least 8 characters.");
    process.exit(1);
  }

  // 1. Teacher login
  let userId: string | null = null;
  const created = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { role: "teacher" } });
  if (created.data.user) {
    userId = created.data.user.id;
    console.log(`Created teacher login for ${email}.`);
  } else {
    const list = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
    userId = list.data.users.find((u) => u.email?.toLowerCase() === email)?.id ?? null;
    if (!userId) {
      console.error(`Could not create or find the teacher login: ${created.error?.message}`);
      process.exit(1);
    }
    console.log(`A login for ${email} already exists. Keeping it.`);
  }

  // 2. Teacher profile
  const { error } = await db.from("profiles").upsert({ id: userId, role: "teacher", display_name: "Teacher", username: email, must_change_password: false, active: true });
  if (error) {
    console.error(`Could not save the teacher profile: ${error.message}\nHave you run the four migrations in supabase/migrations?`);
    process.exit(1);
  }

  // 3. Questionnaire definitions (for the record in the database)
  for (const def of Object.values(SURVEYS)) {
    await db.from("surveys").upsert({ key: def.key, title: def.title, description: def.intro, items: def.items, updated_at: new Date().toISOString() });
  }

  // 4. Storage limits (best effort: the project-wide limit in Supabase may be lower)
  try {
    await db.storage.updateBucket("kb-documents", { public: false, fileSizeLimit: 100 * 1024 * 1024 });
    await db.storage.updateBucket("submissions", { public: false, fileSizeLimit: 15 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"] });
  } catch (e) {
    console.warn(`Note: could not set bucket size limits (${e instanceof Error ? e.message : e}). Check Storage settings in the Supabase dashboard.`);
  }

  console.log("Done. Sign in at /login with the teacher e-mail and password from .env.local.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
