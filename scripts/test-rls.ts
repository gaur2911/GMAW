/**
 * RLS test: applies the SQL migrations to an in-memory Postgres (PGlite + pgvector),
 * stubs the Supabase "auth" schema, and proves that
 *   - a student sees only their own rows,
 *   - a student cannot read the knowledge base, answer keys, tutor sources or jobs,
 *   - a student cannot write rows for another student,
 *   - a teacher can read everything,
 *   - the hybrid search function works and hides admin-only / hidden chunks.
 *
 * Run with:  npm run test:rls
 * No Supabase project or Docker is needed.
 */
import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite/vector";
import fs from "node:fs";
import path from "node:path";

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : "  -> " + detail}`);
  if (!ok) failures++;
}

const A = "00000000-0000-0000-0000-00000000000a";
const B = "00000000-0000-0000-0000-00000000000b";
const T = "00000000-0000-0000-0000-0000000000ff";

async function main() {
  const db = new PGlite({ extensions: { vector } });

  // --- Stub the parts of Supabase the migrations rely on ---
  await db.exec(`
    create schema auth;
    create table auth.users (id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public, auth to anon, authenticated, service_role;
  `);

  const dir = path.join(process.cwd(), "supabase", "migrations");
  for (const f of fs.readdirSync(dir).sort()) {
    const sql = fs.readFileSync(path.join(dir, f), "utf8").replace(/create extension if not exists pgcrypto;/i, "");
    await db.exec(sql);
  }
  // (The table privileges now come from migration 0004, so nothing is granted by hand here.)
  check("migrations 0001-0006 apply cleanly", true);

  // --- Seed data as the superuser (bypasses RLS) ---
  await db.exec(`
    insert into auth.users(id) values ('${A}'), ('${B}'), ('${T}');
    insert into profiles(id, role, username) values
      ('${A}', 'student', 'roll-a'), ('${B}', 'student', 'roll-b'), ('${T}', 'teacher', 'teacher@x');
    insert into students(id, roll_number, full_name) values ('${A}', 'roll-a', 'Student A'), ('${B}', 'roll-b', 'Student B');

    insert into documents(id, title, original_filename, file_path, status)
      values ('10000000-0000-0000-0000-000000000001', 'Doc', 'd.pdf', 'd.pdf', 'ready'),
             ('10000000-0000-0000-0000-000000000002', 'Hidden', 'h.pdf', 'h.pdf', 'ready');
    update documents set visibility = 'hidden' where id = '10000000-0000-0000-0000-000000000002';
    insert into chunks(document_id, chunk_index, content, section_title, admin_only) values
      ('10000000-0000-0000-0000-000000000001', 0, 'Porosity is caused by poor shielding gas coverage in the weld pool.', 'Defects', false),
      ('10000000-0000-0000-0000-000000000001', 1, 'Travel speed that is too fast produces a narrow bead with little penetration.', 'Technique', false),
      ('10000000-0000-0000-0000-000000000001', 2, 'Administrator camera calibration uses a secret menu.', 'Admin', true),
      ('10000000-0000-0000-0000-000000000002', 0, 'Porosity secret text from a hidden document.', 'Hidden', false);

    insert into course_versions(id, version, status, is_active) values ('20000000-0000-0000-0000-000000000001', 1, 'ready', true);
    insert into modules(id, course_version_id, slug, position, title) values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'm1', 1, 'Module');
    insert into units(id, module_id, course_version_id, slug, position, title)
      values ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'u1', 1, 'Unit');
    insert into quiz_questions(course_version_id, unit_id, pool, type, stem, options, correct_ids, explanation)
      values ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'unit', 'single', 'Q?', '[]', '{a}', 'why');
    insert into exercises(id, unit_id, title, objective) values ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'Ex', 'obj');

    insert into exercise_submissions(id, student_id, exercise_id, unit_id, attempt_number)
      values ('60000000-0000-0000-0000-00000000000a', '${A}', '50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 1),
             ('60000000-0000-0000-0000-00000000000b', '${B}', '50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 1);
    insert into tutor_conversations(id, student_id) values ('70000000-0000-0000-0000-00000000000a', '${A}');
    insert into tutor_messages(id, conversation_id, student_id, role, text)
      values ('80000000-0000-0000-0000-00000000000a', '70000000-0000-0000-0000-00000000000a', '${A}', 'tutor', 'hello');
    insert into tutor_message_meta(message_id, student_id, retrieved_chunk_ids) values ('80000000-0000-0000-0000-00000000000a', '${A}', '{}');
    insert into jobs(type) values ('generate_course');

    -- Default course and add-on modules in different states (0006)
    update documents set is_core = true where id = '10000000-0000-0000-0000-000000000001';
    insert into documents(id, title, original_filename, file_path, status)
      values ('10000000-0000-0000-0000-000000000003', 'Teacher upload', 't.pdf', 't.pdf', 'ready');
    insert into chunks(document_id, chunk_index, content, section_title, admin_only) values
      ('10000000-0000-0000-0000-000000000003', 0, 'Porosity can also come from wire contamination in an uploaded note.', 'Upload', false);
    insert into modules(id, course_version_id, slug, position, title, origin, status, source_document_id) values
      ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'addon-live', 2, 'Add-on live', 'addon', 'live', '10000000-0000-0000-0000-000000000003'),
      ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'addon-building', 3, 'Add-on building', 'addon', 'building', '10000000-0000-0000-0000-000000000003'),
      ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'addon-archived', 4, 'Add-on archived', 'addon', 'archived', '10000000-0000-0000-0000-000000000003');
    insert into units(id, module_id, course_version_id, slug, position, title) values
      ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'addon-u-live', 1, 'Live add-on unit'),
      ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'addon-u-building', 1, 'Building add-on unit'),
      ('40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'addon-u-archived', 1, 'Archived add-on unit');
    insert into exercises(unit_id, title, objective) values ('40000000-0000-0000-0000-000000000004', 'Hidden ex', 'obj');
    insert into theory_items(unit_id, position, kind, heading, body_md) values ('40000000-0000-0000-0000-000000000004', 1, 'section', 'Hidden lesson', 'text');
  `);

  async function asUser(sub: string | null, sql: string): Promise<Record<string, unknown>[]> {
    await db.exec(`reset role; select set_config('request.jwt.claim.sub', '${sub ?? ""}', false);`);
    await db.exec(`set role authenticated;`);
    try {
      const r = await db.query<Record<string, unknown>>(sql);
      return r.rows;
    } finally {
      await db.exec(`reset role;`);
    }
  }
  const count = async (sub: string, table: string) =>
    Number((await asUser(sub, `select count(*)::int as n from ${table}`))[0].n);

  // --- Student A ---
  check("student sees only own student row", (await count(A, "students")) === 1);
  check("student sees only own submissions", (await count(A, "exercise_submissions")) === 1);
  check("student cannot read documents", (await count(A, "documents")) === 0);
  check("student cannot read chunks", (await count(A, "chunks")) === 0);
  check("student cannot read quiz answer keys", (await count(A, "quiz_questions")) === 0);
  check("student cannot read jobs", (await count(A, "jobs")) === 0);
  check("student cannot read tutor sources", (await count(A, "tutor_message_meta")) === 0);
  check("student can read own tutor messages", (await count(A, "tutor_messages")) === 1);
  check("student can read live course units only", (await count(A, "units")) === 2);
  check("student cannot read building or archived add-on modules", (await count(A, "modules")) === 2);
  check("student can read exercises of live modules only", (await count(A, "exercises")) === 1);
  check("student cannot read lessons of archived add-on modules", (await count(A, "theory_items")) === 0);
  check("student cannot read unanswered questions", (await count(A, "unanswered_questions")) === 0);

  // --- Student B must not see A's data ---
  check("student B cannot see A's tutor messages", (await count(B, "tutor_messages")) === 0);
  check("student B sees only own submission", (await count(B, "exercise_submissions")) === 1);

  // --- Writes ---
  let blocked = false;
  try {
    await asUser(A, `insert into tutor_messages(conversation_id, student_id, role, text)
                     values ('70000000-0000-0000-0000-00000000000a', '${B}', 'student', 'forged')`);
  } catch { blocked = true; }
  check("student cannot write a message as another student", blocked);

  blocked = false;
  try {
    await asUser(A, `insert into points_events(student_id, kind, points) values ('${A}', 'forged', 1000)`);
  } catch { blocked = true; }
  check("student cannot award themselves points", blocked);

  blocked = false;
  try {
    await asUser(A, `update students set research_id = 'P99' where id = '${A}'`);
    const r = await asUser(A, `select research_id from students where id = '${A}'`);
    blocked = r[0].research_id !== "P99";
  } catch { blocked = true; }
  check("student cannot change their own research id", blocked);

  // --- Teacher ---
  check("teacher sees all students", (await count(T, "students")) === 2);
  check("teacher sees all submissions", (await count(T, "exercise_submissions")) === 2);
  check("teacher sees documents", (await count(T, "documents")) === 3);
  check("teacher sees every module, including archived ones", (await count(T, "modules")) === 4);
  check("teacher sees tutor sources", (await count(T, "tutor_message_meta")) === 1);
  check("teacher sees quiz questions", (await count(T, "quiz_questions")) === 1);

  // --- Hybrid search (keyword only here because no embeddings are stored) ---
  const hits = await db.query<{ content: string }>(
    `select content from hybrid_search('Why does porosity occur in a weld', null, 8)`,
  );
  check("hybrid_search finds the porosity chunk", hits.rows.some((r) => /Porosity is caused/.test(r.content)));
  check("hybrid_search hides admin-only chunks", !hits.rows.some((r) => /secret menu/.test(r.content)));
  check("hybrid_search hides hidden documents", !hits.rows.some((r) => /hidden document/.test(r.content)));

  // --- Search limited to chosen documents (0006): an add-on lesson is written only from its own document ---
  const only = await db.query<{ content: string }>(
    `select content from hybrid_search('Why does porosity occur in a weld', null, 8, 60, array['10000000-0000-0000-0000-000000000003']::uuid[])`,
  );
  check("hybrid_search can be limited to one document", only.rows.length > 0 && only.rows.every((r) => /uploaded note/.test(r.content)));
  const wideHits = await db.query<{ content: string }>(`select content from hybrid_search('Why does porosity occur in a weld', null, 8)`);
  check("hybrid_search without a limit still searches every visible document", wideHits.rows.some((r) => /uploaded note/.test(r.content)) && wideHits.rows.some((r) => /Porosity is caused/.test(r.content)));

  // --- Privileges (0004): signed-in users cannot run server-only functions; visitors see nothing ---
  let denied = false;
  try {
    await asUser(A, `select * from claim_job()`);
  } catch {
    denied = true;
  }
  check("a student cannot run the server-only job function", denied);
  denied = false;
  try {
    await asUser(A, `select * from hybrid_search('porosity', null, 3)`);
  } catch {
    denied = true;
  }
  check("a student cannot run the search function directly", denied);
  denied = false;
  try {
    await db.exec(`reset role; set role anon; select count(*) from students;`);
  } catch {
    denied = true;
  } finally {
    await db.exec(`reset role;`);
  }
  check("a visitor who is not signed in cannot read tables", denied);

  // --- Job claim ---
  const claimed = await db.query<{ id: string | null; status: string | null }>(`select * from claim_job()`);
  check("claim_job returns a queued job and marks it running", claimed.rows[0]?.status === "running");
  const again = await db.query<{ id: string | null }>(`select * from claim_job()`);
  check("claim_job returns nothing when the queue is empty", !again.rows[0]?.id);

  console.log(failures === 0 ? "\nAll RLS tests passed." : `\n${failures} RLS test(s) FAILED.`);
  await db.close();
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
