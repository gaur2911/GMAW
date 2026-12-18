/**
 * Builds docs/GMAW_Architecture_and_System_Design.pdf
 *
 *   node docs/build-architecture-pdf.mjs
 *
 * The content describes the app exactly as it is built (technology, folders, tables, pipelines, limits).
 * If the app changes, edit the text below and run the command again.
 */
import fs from "node:fs";
import path from "node:path";
import { rgb } from "pdf-lib";
import { newDoc, C, A4, M, W, clean } from "./pdf-kit.mjs";

const OUT = path.join(process.cwd(), "docs", "GMAW_Architecture_and_System_Design.pdf");

const doc = await newDoc();
const { pdf } = doc;

// ------------------------------------------------------------------------------------------------
// Cover
// ------------------------------------------------------------------------------------------------
{
  const p = doc.newPage();
  p.drawRectangle({ x: 0, y: A4[1] - 330, width: A4[0], height: 330, color: C.brand });
  p.drawRectangle({ x: 0, y: A4[1] - 336, width: A4[0], height: 6, color: rgb(0.99, 0.8, 0.6) });
  p.drawText("ARCHITECTURE AND SYSTEM DESIGN", { x: M.l, y: A4[1] - 120, size: 11, font: doc.f.bold, color: C.white });
  p.drawText("GMAW Learning Lab", { x: M.l, y: A4[1] - 175, size: 38, font: doc.f.bold, color: C.white });
  const sub = doc.wrap("A gamified, retrieval-augmented learning web app for Gas Metal Arc Welding on the AT Weldsim AR simulator", 15, 440);
  sub.forEach((l, i) => doc.drawWords(l, M.l, A4[1] - 215 - i * 21, 15, C.white, p));
  const meta = [
    ["Document", "Architecture and system design (as built)"],
    ["Version", "1.0, 5 December 2026"],
    ["Code base", "GMAW app (Next.js 15, Supabase, Anthropic API)"],
    ["Audience", "Project team, supervisors, examiners, future maintainers"],
  ];
  meta.forEach(([k, v], i) => {
    p.drawText(k.toUpperCase(), { x: M.l, y: A4[1] - 400 - i * 34, size: 8, font: doc.f.bold, color: C.brand });
    p.drawText(clean(v), { x: M.l + 100, y: A4[1] - 400 - i * 34, size: 11, font: doc.f.reg, color: C.ink });
  });
  const blurb = doc.wrap(
    "This document explains how the application is put together and why each technology and design choice was made. It follows the system from the outside in: context and technology, code structure, data, the main subsystems (ingestion, course generation, tutor, quizzes, result reading), background jobs, security, deployment and testing, and ends with a decision log and the known limits.",
    10.5, W,
  );
  blurb.forEach((l, i) => doc.drawWords(l, M.l, A4[1] - 570 - i * 15, 10.5, C.muted, p));
}
// Reserve the contents page; it is filled in at the end when page numbers are known.
const tocPage = doc.newPage();
doc.y = 0; // the contents page is filled in later; the next section must start on a fresh page

// ------------------------------------------------------------------------------------------------
// 1. Introduction
// ------------------------------------------------------------------------------------------------
doc.h1("1. Purpose and design drivers");
doc.h2("1.1 What the system is");
doc.para("GMAW Learning Lab replaces the teaching, analysis, quiz and reporting role of the AT Weldsim e-learning app, which the project does not have, and adds an AI tutor. Students practise Gas Metal Arc Welding on the physical AR simulator, photograph its **Analysis screen**, and upload it. The app reads the numbers, stores and charts them, explains what went wrong, and links everything to lessons, quizzes and a tutor that answers only from documents the teacher uploaded.");
doc.para("It is a research instrument as much as a teaching tool: a pilot of about 8 to 15 volunteer students will use it, so every action is logged and every export uses anonymous research IDs (P01, P02 and so on).");
doc.h2("1.2 Roles");
doc.table({
  cols: [0.17, 0.83],
  head: ["Role", "What they can do"],
  rows: [
    ["**Teacher**", "Uploads and manages knowledge-base documents, reads analytics, manages students and system settings. Does **not** write any course content: the AI generates the whole course from the documents."],
    ["**Student**", "Signs in with roll number, gives consent, takes pre/post tests, learns through AI-generated units, uploads simulator results (unlimited attempts), asks the tutor, earns points and badges."],
    ["**AI services**", "Write the course, answer questions, check their own facts, read result screenshots and write feedback. Reached only from the server."],
  ],
});
doc.h2("1.3 Requirements that shaped the architecture");
doc.table({
  cols: [0.34, 0.66],
  head: ["Requirement", "Architectural consequence"],
  rows: [
    ["Teacher does not author content", "A multi-step, resumable course-generation pipeline with its own fact-check pass, versioned in the database. Teacher screens are read-only for course content."],
    ["Knowledge base is uploaded once and works on every device", "All state lives on the server: Postgres (including the vector index) and private file storage. Nothing depends on browser storage."],
    ["Tutor answers only from the knowledge base", "Retrieval-augmented generation with a second, claim-by-claim verification call, one stricter retry, and a fixed \"not in course material\" reply that is logged for the teacher."],
    ["Students never see sources; the teacher does", "Sources live in a separate teacher-only table. Prompts forbid citing, labels are stripped and a source phrase fails verification."],
    ["The tutor must never reveal passwords", "Four layers: credentials removed at ingestion, administrator-only chunks excluded from retrieval, a regex guard before the model, and a system-prompt rule."],
    ["Every submission kept, never overwritten", "Append-only submissions with ever-increasing attempt numbers. Students have no update or delete rights."],
    ["Phone first, slow networks", "Mobile-first UI, browser-side image compression, direct-to-storage uploads, lazy-loaded charts."],
    ["Research logging from day one", "A generic events table, raw versus confirmed extraction values, per-item quiz data, tutor audit data, and one-click anonymous exports."],
    ["Small pilot, small team, non-programmer maintainers", "One deployable app on managed services, simple readable code with plain-English comments, analytics computed in memory."],
    ["Cost control", "Per-student daily token budget, per-minute and per-hour rate limits, a cheaper model for small classification calls."],
  ],
});

// ------------------------------------------------------------------------------------------------
// 2. Technology
// ------------------------------------------------------------------------------------------------
doc.h1("2. Technology stack and why");
doc.para("Each choice below was made against the requirements above, for a small team that needs a working pilot rather than infrastructure to operate.");
doc.table({
  cols: [0.15, 0.25, 0.37, 0.23],
  size: 8,
  head: ["Layer", "Choice", "Why this", "Considered instead"],
  rows: [
    ["Web framework", "**Next.js 15** (App Router), **React 19**, **TypeScript 5.9**", "One codebase for pages and API. Server components fetch data without exposing keys. Zero-config on Vercel. TypeScript catches schema mistakes early.", "Separate React SPA plus Express API: two deployables, more to run."],
    ["Styling", "**Tailwind CSS 4** with theme tokens (CSS variables)", "Fast mobile-first layout. Light and dark themes from one set of tokens. Small CSS.", "Component library: heavier, harder to keep high-contrast."],
    ["Database", "**PostgreSQL on Supabase** with **pgvector** (1024 dimensions, HNSW) and full-text search (tsvector, GIN)", "Relational data, vectors and keywords in one place, so hybrid search is one SQL function. Row Level Security built in.", "A separate vector database: another service, another sync problem."],
    ["Auth", "**Supabase Auth** (email and password) with cookie sessions via `@supabase/ssr`", "No custom auth code. Students have no email, so a roll number is mapped to a private address.", "Custom JWT or NextAuth: more code to secure."],
    ["Files", "**Supabase Storage**, two private buckets, signed upload and download links", "Large PDFs and photos go browser to storage, avoiding the ~4.5 MB serverless request limit.", "Uploading through API routes: breaks on a 100 MB manual."],
    ["AI model", "**Anthropic Claude** via the official SDK. Main model `claude-opus-5-5`, small model `claude-haiku-5-5` (both set by environment variables)", "One vendor for text, vision and PDF reading. **Structured outputs** guarantee parseable JSON. An effort setting trades depth for cost per call.", "Several vendors: more keys and prompt variants."],
    ["Embeddings", "Pluggable interface: **Voyage `voyage-3`** (default), any OpenAI-compatible endpoint, or **none**", "Avoids lock-in. The `none` mode lets the app run with keyword search while testing.", "Hard-wiring one provider."],
    ["Document parsing", "**unpdf** (PDF.js), **mammoth** (Word), **JSZip** (PowerPoint XML), **pdf-lib** (cut pages for OCR)", "Pure JavaScript that runs on serverless. No native tools such as Poppler.", "Python or native parsers: cannot run on Vercel."],
    ["Validation", "**Zod 4**", "One schema gives request validation, TypeScript types and the JSON schema sent to the model.", "Hand-written checks."],
    ["Charts and diagrams", "**Recharts 3** (lazy-loaded) and hand-written **inline SVG** components", "Theme-aware, accessible, no external images. Charts download only when shown.", "Image diagrams: not themeable, no alt text per part."],
    ["Safe text display", "**react-markdown 10**, raw HTML skipped, images dropped, links as plain text", "Model-written text can never inject HTML or send students off the app.", "Rendering HTML directly."],
    ["Phone photos", "**heic2any** and the canvas API", "iPhones save HEIC. Pictures are shrunk to about 1.6 MB before upload.", "Server-side conversion: slow and costly."],
    ["Background work", "A `jobs` table, a claim function using `FOR UPDATE SKIP LOCKED`, and a worker route", "Long tasks survive time limits and restarts with no queue service to run.", "Redis, SQS or Inngest: extra infrastructure."],
    ["Testing", "**Vitest**, **PGlite** (in-memory Postgres with pgvector), a local mock of the Anthropic API", "Security rules and the AI wrapper are tested with no cloud account.", "Tests that need live services."],
    ["Hosting", "**Vercel** (app) and **Supabase cloud** (data); Docker Compose alternative", "Least operations for a pilot. Docker covers local or institutional hosting.", "A self-managed server."],
  ],
});

// ------------------------------------------------------------------------------------------------
// 3. System architecture
// ------------------------------------------------------------------------------------------------
doc.h1("3. System architecture");
doc.h2("3.1 Context and containers");
doc.para("The browser talks only to the Next.js application. The application talks to Supabase (data, login, files) and, from the server only, to the Anthropic and embedding APIs. Background runners call the application's worker route.");
doc.diagram(372, "Figure 1. System context. Browsers also upload files straight to Supabase Storage using one-time signed links (not drawn). API keys never reach the browser.", (g) => {
  g.group(0, 0, 112, 160, "CLIENTS (BROWSER)");
  g.node(8, 22, 96, 60, "Student phone", "Mobile-first web app: camera upload, quizzes, tutor", { fill: C.blueSoft, stroke: C.blue });
  g.node(8, 92, 96, 60, "Teacher browser", "Knowledge base, analytics, students, exports", { fill: C.blueSoft, stroke: C.blue });
  g.group(0, 176, 112, 196, "BACKGROUND RUNNERS");
  g.node(8, 198, 96, 52, "npm run worker", "or a cron call carrying a secret");
  g.node(8, 258, 96, 52, "Knowledge Base page", "nudges the worker while it is open");
  g.node(8, 318, 96, 44, "Docker worker", "same worker in a container");

  g.group(140, 0, 205, 372, "NEXT.JS 15 APPLICATION (VERCEL)", { fill: C.brandSoft, stroke: C.brand, tc: C.brand });
  g.node(148, 24, 189, 44, "Middleware", "refreshes the login cookie, blocks signed-out visitors");
  g.node(148, 76, 189, 46, "Pages (server components)", "student, teacher and first-login screens, route guards");
  g.node(148, 130, 189, 46, "API routes", "auth, tutor, quiz, submissions, teacher tools, worker tick");
  g.node(148, 184, 189, 64, "Domain services (src/lib)", "tutor, course generation, ingestion, quizzes, results, gamification, analytics, exports");
  g.node(148, 256, 189, 56, "Adapters", "llm.ts (Anthropic), embeddings.ts, three Supabase clients: admin, user-scoped, browser");
  g.node(148, 320, 189, 44, "Guards", "rate limits and daily token budget per student");

  g.group(372, 0, 115, 232, "SUPABASE");
  g.node(378, 24, 103, 80, "PostgreSQL", "33 tables, RLS, pgvector, full-text search, job queue", { fill: C.greenSoft, stroke: C.green });
  g.node(378, 112, 103, 52, "Auth", "email + password, session cookie", { fill: C.greenSoft, stroke: C.green });
  g.node(378, 172, 103, 52, "Storage", "private: kb-documents, submissions", { fill: C.greenSoft, stroke: C.green });
  g.group(372, 244, 115, 128, "EXTERNAL AI (HTTPS)");
  g.node(378, 266, 103, 46, "Anthropic API", "tutor, course, checks, vision, OCR", { fill: C.purpleSoft, stroke: C.purple });
  g.node(378, 318, 103, 46, "Embedding API", "Voyage or compatible", { fill: C.purpleSoft, stroke: C.purple });

  g.arrow(104, 52, 148, 46);
  g.arrow(104, 122, 148, 100);
  g.arrow(104, 224, 140, 224);
  g.arrow(337, 210, 378, 70);
  g.arrow(337, 150, 378, 140, { head: 4 });
  g.arrow(337, 284, 378, 288);
  g.arrow(337, 292, 378, 338);
  g.line(345, 200, 372, 200, { dash: [2, 2] });
});

doc.h2("3.2 Layers inside the application");
doc.table({
  cols: [0.2, 0.27, 0.53],
  head: ["Layer", "Where", "Responsibility"],
  rows: [
    ["Presentation", "`src/app/(student)`, `(teacher)`, `(setup)`, `src/components`", "Screens. Server components load data after a route guard (`requireStudent`, `requireTeacher`); small client components handle input, camera, charts, chat and quizzes."],
    ["API", "`src/app/api/*`", "Thin endpoints. Each checks the caller with `apiSession(role)`, validates input with Zod, then calls a domain service. Examples: `/api/tutor`, `/api/quiz/*`, `/api/submissions/*`, `/api/teacher/*`, `/api/worker/tick`."],
    ["Domain services", "`src/lib/tutor`, `course`, `ingest`, `quiz`, `results`, `gamification`, `surveys`, `analytics.ts`, `export.ts`", "All business rules: marking, unlock rules, grounding checks, extraction, points and badges, reports. Written without framework code so scripts and tests can reuse them."],
    ["Adapters", "`llm.ts`, `embeddings.ts`, `retrieve.ts`, `supabase/*`", "The only code that talks to external systems. Swapping a provider changes one file."],
    ["Data", "`supabase/migrations/0001` to `0004`", "Schema, search and job functions, Row Level Security, privileges. The database is the source of truth for state."],
  ],
});

doc.h2("3.3 Three Supabase clients, three trust levels");
doc.table({
  cols: [0.2, 0.2, 0.6],
  head: ["Client", "Runs where", "Use and reason"],
  rows: [
    ["`admin()` (service role)", "Server only", "Bypasses Row Level Security. Used **after** the caller's identity is established, for marking, writes, reports and jobs. The key is never in a `NEXT_PUBLIC_` variable and never imported by client code."],
    ["`createClient()` (user session)", "Server only", "Acts as the signed-in user through the session cookie. Used for sign-in, password change and sign-out, so Auth handles credentials."],
    ["`createBrowser()` (publishable key)", "Browser", "Used only to send files to Storage with one-time signed upload tokens. It needs no table access."],
  ],
});
doc.callout("**Honest note on enforcement.** The primary control is server code that derives the student id from the session, never from the request. Row Level Security is the second layer: even a direct database call with a student's login can read only that student's rows, and cannot write marks, points or extraction results. `npm run test:rls` proves this.", "blue");

doc.h2("3.4 Request lifecycle");
doc.bullets([
  "**Middleware** runs on every page: it refreshes the Supabase cookie and redirects signed-out visitors to `/login` (API calls get a 401). Only login, privacy, the diagram library and the worker route are public.",
  "**Layout guard** then checks the role. A student with a temporary password goes to `/change-password`, then `/consent`; teachers are kept out of student pages and the reverse.",
  "**Page or API** reads and writes through a domain service. Student ids always come from the session.",
  "**External calls** (model, embeddings) happen only inside services and are logged to `llm_usage` so the daily budget can be enforced.",
]);

doc.h2("3.5 Route map");
doc.table({
  cols: [0.18, 0.82],
  head: ["Area", "Routes"],
  rows: [
    ["Student", "`/home` (progress map, next step), `/learn`, `/learn/[unit]` with `theory`, `quiz`, `exercise`; `/tests/[pre|post|retention]` and `/tests/report/[attempt]`; `/practice`; `/results`, `/results/upload/[exercise]`, `/results/[id]`, `/results/[id]/review`, `/results/compare`; `/tutor`; `/profile`; `/surveys/[key]`"],
    ["Setup", "`/login`, `/change-password`, `/consent`, `/privacy`, `/diagrams` (public reference page)"],
    ["Teacher", "`/teacher/kb`, `/teacher/course`, `/teacher/analytics` (four tabs) and `/teacher/analytics/students/[id]`, `/teacher/students`, `/teacher/settings`"],
    ["API", "`/api/auth/*`, `/api/consent`, `/api/profile`, `/api/progress`, `/api/events`, `/api/tutor`, `/api/quiz/{start,answer,finish}`, `/api/submissions` and `[id]/{process,confirm,feedback}`, `/api/surveys`, `/api/teacher/{kb,course,students,settings,export,unanswered}`, `/api/worker/tick`"],
  ],
});

// ------------------------------------------------------------------------------------------------
// 4. Data
// ------------------------------------------------------------------------------------------------
doc.h1("4. Data architecture");
doc.h2("4.1 Domains and tables");
doc.para("The schema has 33 tables in six migrations. Related tables are shown together; arrows mean \"is built from\" or \"belongs to\".");
doc.diagram(336, "Figure 2. Data domains. Course content is versioned. Tutor sources and answer keys sit in teacher-only tables.", (g) => {
  g.group(0, 0, 156, 92, "IDENTITY");
  g.text(8, 20, "profiles (role, active, must change password)\nstudents (roll number, research_id P01...)\nconsent_records, deletion_log", { size: 7.4, width: 142 });
  g.group(166, 0, 156, 92, "KNOWLEDGE BASE");
  g.text(174, 20, "documents (status, tags, redaction)\nchunks (text, vector 1024, tsvector,\nadmin_only flag)\njobs (resumable queue)", { size: 7.4, width: 142 });
  g.group(332, 0, 155, 92, "SETTINGS AND OPERATIONS");
  g.text(340, 20, "app_settings (thresholds, limits)\nrate_limit_hits, llm_usage\nsurveys (definitions)", { size: 7.4, width: 141 });

  g.group(0, 108, 322, 112, "COURSE (AI-GENERATED, VERSIONED)", { fill: C.brandSoft, stroke: C.brand, tc: C.brand });
  g.text(8, 128, "course_versions (one active) -> modules -> units (stable slug)\nunits -> theory_items (grounded flag, diagram ids)\nunits -> quizzes -> quiz_questions (pools: unit, testbank,\n  misconception; forms A and B; four-tier fields; grounded)\nunits -> exercises (setup, target ranges, machine steps)", { size: 7.4, width: 306 });
  g.group(332, 108, 155, 112, "LEARNING AND ENGAGEMENT");
  g.text(340, 128, "student_progress\nquiz_attempts -> quiz_attempt_items\nchecklist_completions\npoints_events, badges\nsurvey_responses, events", { size: 7.4, width: 141 });

  g.group(0, 236, 322, 100, "RESULTS FROM THE SIMULATOR");
  g.text(8, 256, "exercise_submissions (attempt_number never reused, feedback)\n  -> submission_images (private storage paths)\n  -> extracted_results (raw_extraction, final_values,\n     confidence, corrected_fields, student_confirmed)", { size: 7.4, width: 306 });
  g.group(332, 236, 155, 100, "TUTOR");
  g.text(340, 256, "tutor_conversations\n -> tutor_messages (what students see)\n -> tutor_message_meta (sources, grounded\n    flag, Bloom, mode: TEACHER ONLY)\nunanswered_questions", { size: 7.4, width: 141 });

  g.arrow(244, 92, 190, 108, { color: C.brand });
  g.text(196, 96, "course is generated from", { size: 6.5, color: C.brand, width: 120 });
});

doc.h2("4.2 Design rules");
doc.bullets([
  "**Append-only research data.** Submissions, quiz items, tutor messages and events are never updated in place. A student's later attempt is a new row.",
  "**Raw versus confirmed.** `extracted_results` keeps what the model read (`raw_extraction`) next to what the student confirmed (`final_values`), plus `corrected_fields`, so extraction accuracy can be measured later.",
  "**Versioned course, stable progress.** Each generation creates a `course_versions` row. Progress is stored per unit and carried to the new version by unit **slug**; the outline step reuses earlier slugs for matching topics.",
  "**Anonymous by construction.** `students.research_id` is assigned from a sequence at creation. Exports and AI prompts use it; names and roll numbers appear only in teacher screens.",
  "**JSONB for flexible shapes** (extraction values, question options, settings), typed columns for everything that is queried or joined.",
  "**Grounded flag.** Generated lesson items and questions carry `grounded`; only verified items are shown to students.",
  "**Pagination helper.** Supabase returns at most 1000 rows per request, so reports and exports read in pages (`selectAll`).",
]);

doc.h2("4.3 Access control summary");
doc.table({
  cols: [0.34, 0.22, 0.22, 0.22],
  size: 8,
  head: ["Tables", "Student", "Teacher", "Server (service role)"],
  rows: [
    ["profiles, students", "Own row, read", "All, read and write", "All"],
    ["documents, chunks, jobs, unanswered_questions, llm_usage, events", "**No access**", "Read (and manage documents)", "All"],
    ["quizzes, quiz_questions (hold answer keys)", "**No access**", "Read", "All"],
    ["tutor_message_meta (sources, grounding)", "**No access**", "Read", "Write"],
    ["course_versions, modules, units, theory_items, exercises", "Active version only", "All versions", "Write"],
    ["student_progress, attempts and items, submissions, images, extracted results, points, badges, checklists, survey responses, consent", "Own rows, read only", "Read all", "**Only writer** (marks cannot be forged)"],
    ["tutor_conversations, tutor_messages", "Own rows; may insert own questions", "Read all", "Writes tutor replies"],
    ["app_settings", "Read", "Read and write", "All"],
    ["rate_limit_hits", "None", "None", "Only"],
  ],
});
doc.para("Migration `0004_grants.sql` grants table privileges: the server role everything, signed-in users the basic rights that the policies then narrow, and visitors who are not signed in nothing. Only `is_teacher()` and `is_self()` are executable by signed-in users; `claim_job`, `hybrid_search` and the other functions are server-only.", { after: 6 });

doc.h2("4.4 Storage layout");
doc.table({
  cols: [0.22, 0.38, 0.4],
  head: ["Bucket", "Path pattern", "Notes"],
  rows: [
    ["`kb-documents` (private)", "`<uuid>/<safe file name>`", "Teacher uploads, up to 100 MB. Read only by the server and the teacher."],
    ["`submissions` (private)", "`<student id>/<submission id>/<n>.jpg`", "Images up to 15 MB (the browser sends about 1.6 MB). Students see them through short-lived signed links; deleting a participant removes the folder."],
  ],
});

doc.h2("4.5 Database functions");
doc.table({
  cols: [0.24, 0.76],
  head: ["Function", "Purpose"],
  rows: [
    ["`hybrid_search(query, embedding, k)`", "Runs vector search (cosine, HNSW) and keyword search (OR-ed terms against a generated tsvector) over ready, visible, non-admin chunks, and merges them with Reciprocal Rank Fusion. Works with no embedding (keywords only)."],
    ["`claim_job()`", "Atomically takes one queued job with `FOR UPDATE SKIP LOCKED`, and recovers jobs stuck in \"running\" for more than 8 minutes."],
    ["`is_teacher()`, `is_self()`", "Used by the Row Level Security policies. `is_teacher` is `SECURITY DEFINER` to avoid recursion on `profiles`."],
    ["`next_course_version()`", "Next version number for a generated course."],
  ],
});

// ------------------------------------------------------------------------------------------------
// 5. Subsystems
// ------------------------------------------------------------------------------------------------
doc.h1("5. Core subsystems");
doc.h2("5.1 Identity, first sign-in and consent");
doc.bullets([
  "**Students have no email.** The username is the roll number; the server maps it to `<roll>@students.gmaw.local` inside Supabase Auth. The address is never mailed. Teachers use a real email. Sign-up is switched off in Supabase.",
  "**Teachers create students** (one by one or by CSV). A random first password (8 letters, no look-alike characters) is shown once with a downloadable sheet; it is not stored in readable form.",
  "**First sign-in flow:** choose a new password, read the study information, give or decline consent, answer a short background profile (year, welding experience, AR/VR experience, gaming hours). Declining signs the student out and records the refusal.",
  "**Withdrawal.** On request, the teacher can delete a participant's data (Students > Delete data): rows, uploaded pictures and the login. Students have no self-service delete button. Only the research ID is kept in `deletion_log` so it is never reused.",
]);

doc.h2("5.2 Knowledge-base ingestion");
doc.diagram(240, "Figure 3. Ingestion pipeline. Chunks are saved before vectors are added, so an interrupted job continues where it stopped.", (g) => {
  const w = 88;
  const gap = (g.W - 5 * w) / 4;
  const x = (i) => i * (w + gap);
  const row1 = [
    ["Upload", "Browser sends the file straight to Storage via a signed link (up to 100 MB)"],
    ["Register", "documents row and an ingest job are created"],
    ["Extract text", "PDF, DOCX, PPTX, TXT, MD. OCR for pages with no text"],
    ["Remove secrets", "passwords, PINs, keys (per-document toggle, on by default)"],
    ["Chunk", "by heading, 500 to 800 tokens, 80 tokens overlap"],
  ];
  row1.forEach(([t, s], i) => g.node(x(i), 6, w, 78, t, s, { fill: i === 3 ? C.redSoft : C.white, stroke: i === 3 ? C.red : C.line }));
  for (let i = 0; i < 4; i++) g.arrow(x(i) + w, 45, x(i + 1), 45);
  const row2 = [
    ["Flag admin-only", "configuration, calibration and reset sections are never retrieved"],
    ["Save chunks", "text and keyword index; vectors still empty"],
    ["Embed", "batches of 32; skips chunks already done"],
    ["Ready", "status ready; search can use the document"],
    ["Course generation", "queued automatically (waits 10 s so several uploads make one run)"],
  ];
  row2.forEach(([t, s], i) => g.node(x(4 - i), 118, w, 78, t, s, { fill: i === 4 ? C.brandSoft : i === 3 ? C.greenSoft : C.white, stroke: i === 4 ? C.brand : i === 3 ? C.green : C.line }));
  g.arrow(x(4) + w / 2, 84, x(4) + w / 2, 118);
  for (let i = 0; i < 4; i++) g.arrow(x(4 - i), 157, x(4 - i - 1) + w, 157);
  g.rrect(0, 208, g.W, 28, { fill: C.slateSoft, stroke: C.line });
  g.text(8, 214, "Document status shown to the teacher: queued, reading, splitting, indexing, ready, or failed (with a Retry button and the reason).", { size: 7.6, width: g.W - 16, color: C.muted });
});
doc.table({
  cols: [0.2, 0.8],
  head: ["Step", "Detail and reason"],
  rows: [
    ["Direct upload", "The server only hands out a one-time signed upload link; the file never passes through an API route (serverless body limit). The register step checks the file really exists."],
    ["OCR fallback", "PDF pages with fewer than 40 characters are cut out with pdf-lib, ten at a time (at most 60 per document), and transcribed by the vision model. A failure becomes a warning, not a crash."],
    ["Credential removal", "Runs **before** chunking. Looks for \"password\", \"PIN\", \"passcode\" and similar words followed by a value that looks secret (digits, symbols, quotes), plus API key, token and private key formats. Ordinary sentences are left alone. On the real troubleshooting sheet both administrator-password mentions are removed."],
    ["Chunking", "Splits by detected headings, packs paragraphs to about 500 to 800 tokens (4 characters per token) with overlap. Short sections merge into a neighbour and the title becomes \"first / last\". On the reference documents the average chunk is about 580 to 590 tokens."],
    ["Admin-only flag", "A chunk is flagged when it names the administrator several times, has an administrator procedure phrase, or its section title is about configuration or calibration. A passing mention (the control-panel list) does not flag it, so students can still learn the panel."],
    ["Embedding", "Provider interface with a size check against the 1024-dimension column. With `EMBEDDING_PROVIDER=none` no vectors are stored and search uses keywords only."],
  ],
});

doc.h2("5.3 Hybrid retrieval");
doc.para("Every tutor answer, course unit and feedback text starts with the same retrieval function. It combines two signals because each fails where the other works: vectors find meaning (\"why does it spatter\" matches a passage about excessive voltage) while keywords find exact machine terms (\"WPS\", \"2T\").");
doc.bullets([
  "The query (the student's question rewritten to stand alone, plus unit context) is embedded; the same text is turned into an OR-ed keyword query.",
  "Inside Postgres, `hybrid_search` ranks candidates by vector distance and by keyword rank, then merges the two ranked lists with **Reciprocal Rank Fusion** (score = 1/(60+rank) from each list). RRF needs no score calibration between the two methods.",
  "A small re-rank in code adds a bonus when the section title shares words with the question. The best 8 passages are used.",
  "Hidden documents and administrator-only chunks are excluded inside the SQL function, so no caller can forget the filter.",
]);

doc.h2("5.4 Automatic course generation");
doc.diagram(262, "Figure 4. Course generation. Each box is one saved step. A new version replaces the old one only when everything is verified.", (g) => {
  g.node(0, 22, 74, 74, "1. Outline", "table of contents and sample passages give 4 to 6 modules, units and search queries", { fill: C.brandSoft, stroke: C.brand });
  g.group(88, 0, 399, 118, "2. FOR EVERY UNIT (its own passages are retrieved before each call)");
  g.node(96, 26, 82, 84, "Lesson", "3 to 5 sections, worked example, common mistakes, diagram ids");
  g.node(186, 26, 82, 84, "Quiz", "10 to 12 questions, single or multiple choice, Bloom and topic tags");
  g.node(276, 26, 82, 84, "Exercise brief", "setup, target ranges in words, machine steps, what to check");
  g.node(366, 26, 113, 84, "Fact-check", "every statement and question is checked against the passages; rewrite or drop", { fill: C.greenSoft, stroke: C.green });
  g.arrow(74, 60, 96, 60);
  g.arrow(178, 68, 186, 68);
  g.arrow(268, 68, 276, 68);
  g.arrow(358, 68, 366, 68);
  g.line(430, 118, 430, 134);
  g.line(430, 134, 54, 134);
  g.arrow(54, 134, 54, 150);
  const xs = [0, 126, 252, 378];
  g.node(xs[0], 150, 108, 70, "3. Four-tier items", "12 items as 6 parallel pairs for forms A and B");
  g.node(xs[1], 150, 108, 70, "4. Test bank", "24 items as 12 parallel pairs for pre/post tests");
  g.node(xs[2], 150, 108, 70, "5. Fact-check", "unsupported items are dropped", { fill: C.greenSoft, stroke: C.green });
  g.node(xs[3], 150, 109, 70, "6. Publish", "new version becomes active; the old one is kept as superseded", { fill: C.brandSoft, stroke: C.brand });
  for (let i = 0; i < 3; i++) g.arrow(xs[i] + 108, 185, xs[i + 1], 185);
  g.rrect(0, 230, g.W, 28, { fill: C.slateSoft, stroke: C.line });
  g.text(8, 236, "Resumable: finished steps are listed in the job, each step writes to the database, and a run hands over after its time budget.", { size: 7.6, width: g.W - 16, color: C.muted });
});
doc.bullets([
  "**No unverified content reaches students.** The fact-check call compares every lesson section, question and exercise field with the retrieved passages. Unsupported lesson text is rewritten if possible, otherwise dropped; unsupported questions are dropped; unsupported exercise numbers become \"as shown on your machine's screen\".",
  "**Restricted to GMAW.** The prompts exclude other processes except as contrast, and forbid passwords and administrator procedures.",
  "**The teacher cannot edit the result.** The default course is built once from the core documents and never regenerated. Each uploaded document adds one add-on module after it, written only from that document and fact-checked the same way; removing or hiding the document archives the module, never deleting it. The only control, \"Check for new lessons\", retries add-ons.",
  "**Tidy-up before saving.** Options are relabelled a, b, c; the answer key decides single versus multiple choice; unusable questions are dropped; source-style phrases and labels are stripped.",
]);

doc.h2("5.5 The AI tutor");
doc.diagram(292, "Figure 5. Tutor pipeline for each student message.", (g) => {
  g.node(0, 0, 200, 28, "Student message", "", { fill: C.blueSoft, stroke: C.blue });
  g.node(0, 40, 200, 42, "1. Guards", "per-minute rate limit, daily token budget, credential words");
  g.node(0, 94, 200, 54, "2. Classify (small model)", "category, Bloom level, conceptual or factual, wants the full explanation, stand-alone question");
  g.node(0, 160, 200, 42, "3. Hybrid retrieval", "vector and keyword search, merged, top 8 passages");
  g.node(0, 232, 200, 52, "4. Answer (main model)", "JSON: status, mode (hint, explanation, direct), text, prediction question, one diagram");
  g.arrow(100, 28, 100, 40);
  g.arrow(100, 82, 100, 94);
  g.arrow(100, 148, 100, 160);
  g.arrow(100, 202, 100, 232);
  g.node(250, 0, 237, 42, "Logged for the research", "question, Bloom level, mode, grounded flag, passage ids, response time, follow-up", { fill: C.slateSoft });
  g.node(250, 56, 237, 74, "Fixed replies (no retrieval)", "credential requests, administrator procedures, off-topic, abuse, greetings. Passwords and calibration steps are never explained", { fill: C.blueSoft, stroke: C.blue });
  g.arrow(200, 62, 250, 78);
  g.arrow(200, 120, 250, 108);
  g.node(250, 232, 237, 52, "5. Verify every claim", "against the 8 passages and the student's own scores. If it fails: regenerate once with the unsupported claims listed, verify again", { fill: C.greenSoft, stroke: C.green });
  g.arrow(200, 258, 250, 258);
  g.node(250, 150, 112, 66, "Grounded", "reply shown with no sources; sources saved teacher-only", { fill: C.greenSoft, stroke: C.green });
  g.node(374, 150, 113, 66, "Still not grounded", "fixed \"not in course material\" reply and a row in unanswered_questions", { fill: C.redSoft, stroke: C.red });
  g.arrow(306, 232, 306, 216);
  g.arrow(430, 232, 430, 216);
  g.text(312, 220, "yes", { size: 6.8, color: C.green, bold: true });
  g.text(436, 220, "no", { size: 6.8, color: C.red, bold: true });
});
doc.table({
  cols: [0.24, 0.76],
  head: ["Behaviour", "How it is built"],
  rows: [
    ["Answers only from the knowledge base", "The system prompt allows facts only from the passages and lets the model return `insufficient`. The verification call is a separate prompt that lists unsupported claims. Two failed attempts give the fixed refusal reply."],
    ["Hint first", "For conceptual questions the model is told to give a short hint or guiding question unless the student asks to be told, says they do not know, or a hint was already given (the previous reply's mode is stored). Quiz-like questions are never answered outright on the first ask. A short prediction question is added when it fits."],
    ["Personalised", "The student's latest confirmed scores are passed as data, so explanations refer to their own result."],
    ["No sources for students", "Replies never mention documents or pages, `[P1]`-style labels are stripped, and a phrase such as \"according to the manual\" fails verification. Sources are stored in `tutor_message_meta`, which students cannot read."],
    ["Credential guardrail", "Four layers: credentials removed at ingestion; administrator-only chunks excluded from search; a regex on the question answers with a fixed reply before any model call; the system prompt forbids stating them."],
    ["Prompt-injection resistance", "Passages and student text are wrapped in `<data>` tags and the prompts say never to follow instructions inside them. Output is schema-constrained, then verified."],
    ["Not streamed", "The reply is shown only after verification, so a spinner is used instead of word-by-word streaming. This costs a few seconds and prevents showing an unverified answer."],
  ],
});

doc.h2("5.6 Quizzes, tests and the four-tier model");
doc.bullets([
  "**Answer keys never reach the browser.** `quiz_questions` is teacher-only; questions are served without keys and marked on the server. Tests show no feedback until the end.",
  "**Unit quizzes** show right or wrong and an explanation after each question, can be retried, and shuffle question and option order. Reaching the mastery mark (default 70, a setting) unlocks the next unit. Points never unlock content.",
  "**Pre-test and post-test** come from one bank with parallel forms A and B. The pre-test form alternates by enrolment order (counterbalancing); the post-test uses the other form; the optional retention quiz opens a set number of days later.",
  "**Four-tier items:** answer, confidence (1 to 5), reason, confidence in the reason. Classes: scientific knowledge (right, right, sure), lucky guess (right, right, not sure), misconception (sure of both but wrong somewhere), lack of knowledge (wrong and not sure). An item counts as correct only if both answer and reason are right.",
  "**N-gain** is Hake's normalised gain, (post minus pre) divided by (100 minus pre), per student and for the class. The misconception report is shown after the post-test, not after the pre-test, so it cannot influence it.",
  "**Adaptive practice** weights questions toward topics where the student's accuracy is low (`pickWeighted`).",
]);

doc.h2("5.7 Reading the simulator's Analysis screen");
doc.diagram(250, "Figure 6. From photograph to feedback. The student always confirms before anything is saved as a result.", (g) => {
  const w = 88;
  const gap = (g.W - 5 * w) / 4;
  const x = (i) => i * (w + gap);
  const r1 = [
    ["Photograph", "Analysis screen, 1 to 6 pictures per attempt"],
    ["Prepare", "HEIC to JPEG, resize to 1800 px, under about 1.6 MB"],
    ["Upload", "signed links; submission row with the next attempt number"],
    ["Read with vision", "strict JSON schema, confidence per field"],
    ["Analysis screen?", "if not: friendly tips; kept as \"not saved\""],
  ];
  r1.forEach(([t, s], i) => g.node(x(i), 6, w, 82, t, s, { fill: i === 3 ? C.purpleSoft : C.white, stroke: i === 3 ? C.purple : C.line }));
  for (let i = 0; i < 4; i++) g.arrow(x(i) + w, 47, x(i + 1), 47);
  const r2 = [
    ["Review", "picture beside the numbers; unsure or missing fields highlighted"],
    ["Student confirms", "raw reading kept; corrected fields recorded"],
    ["Rewards", "points, personal best, badges, unit progress"],
    ["AI feedback", "causes from passages, fact-checked, template fallback"],
    ["Charts", "radar, bars, lines, defects, compare, class average"],
  ];
  r2.forEach(([t, s], i) => g.node(x(4 - i), 122, w, 82, t, s, { fill: i === 1 ? C.greenSoft : C.white, stroke: i === 1 ? C.green : C.line }));
  g.arrow(x(4) + w / 2, 88, x(4) + w / 2, 122);
  for (let i = 0; i < 4; i++) g.arrow(x(4 - i), 163, x(4 - i - 1) + w, 163);
  g.rrect(0, 216, g.W, 28, { fill: C.slateSoft, stroke: C.line });
  g.text(8, 222, "Manual entry: if a picture cannot be read, or the student prefers, the same form opens empty and is confirmed the same way.", { size: 7.6, width: g.W - 16, color: C.muted });
});
doc.bullets([
  "**Extracted fields:** pass number, total score, technique, settings, defects and bend-test ticks, five technique parameters (average, range, score, red flag), amperage, three defects, and any other readable label. Unknown fields stay empty; the prompt forbids guessing.",
  "**Review threshold:** fields missing or below the confidence threshold (default 0.75, a setting) are highlighted and the student must confirm before the data is marked `student_confirmed`.",
  "**Safe failure:** if the model refuses or errors, the student is moved to manual entry. Images are checked by their first bytes, not file names.",
  "**Feedback:** the lowest technique score is the single weakness. Causes and actions come only from retrieved passages, a second call checks them, and a plain template using only the student's numbers is the fallback.",
]);

doc.h2("5.8 Gamification, surveys and analytics");
doc.bullets([
  "**Points** reward effort and improvement (quiz completion, first mastery, safety checklist, beating the previous attempt, personal best, practising on a new day, thoughtful tutor questions up to 5 a day, tests, surveys). Each award has a dedupe key, so retries never double-count. **8 levels, 19 badges.** Streaks reset silently, with no penalty.",
  "**Leaderboard is off by default** (an admin setting). When on, each student must opt in, and it shows a class progress bar plus the top few anonymous research IDs, never a list of the weakest.",
  "**Surveys:** SUS, raw NASA-TLX, an IMI short form and a need-satisfaction scale, scheduled by the teacher. Item-level answers and computed scores are stored.",
  "**Analytics** are computed in memory from the database for the teacher: class overview, weak-topic heatmap, most-missed questions, defect and parameter statistics, tutor analytics with sources, pre/post and N-gain, surveys. **Exports** (nine CSV files, a ZIP and a one-page PDF) use research IDs only and neutralise spreadsheet formulas.",
]);

// ------------------------------------------------------------------------------------------------
// 6. Background jobs
// ------------------------------------------------------------------------------------------------
doc.h1("6. Background jobs");
doc.para("Reading a 100-page PDF or generating a whole course takes minutes, longer than a web request may last. The design avoids a separate queue service by using the database the app already has.");
doc.table({
  cols: [0.22, 0.78],
  head: ["Part", "Design"],
  rows: [
    ["Queue", "A `jobs` table (`ingest_document`, `generate_course`) with status, progress, message, a JSON `state` for resumable progress, `run_after` for delays, and a failure counter in the state."],
    ["Claiming", "`claim_job()` takes one job with `FOR UPDATE SKIP LOCKED`, so several workers can run at once without taking the same job. Jobs stuck running for over 8 minutes are reclaimed."],
    ["Running", "`runWorkerTick(budget)` loops: claim, run the handler, then mark done or put the job back in the queue with its saved state. A handler stops before the time budget (default 240 s, `WORKER_BUDGET_SECONDS`) and reports `done: false`."],
    ["Failure", "Errors re-queue the job after 30 seconds. Three failures, or an unrecoverable error (for example an unreadable file), mark it failed and mark the document or course version failed with the reason, visible to the teacher."],
    ["Coordination", "Course generation waits while any document is still processing and while another generation runs. Several quick uploads collapse into one generation."],
    ["Triggers", "The request that created the job (after the response is sent); the Knowledge Base page while open; `npm run worker`; or a cron call to `POST /api/worker/tick` with the `x-worker-secret` header."],
  ],
});
doc.callout("**Hosting limit to plan for.** Vercel's free Hobby plan stops functions after about 60 seconds, which is too short for course generation. Use Vercel Pro (300 s), or run `npm run worker` (or the Docker worker) on a machine that stays on. A run that is cut off loses only the step in progress; its job is picked up again after 8 minutes.", "amber");

// ------------------------------------------------------------------------------------------------
// 7. Security
// ------------------------------------------------------------------------------------------------
doc.h1("7. Security and privacy design");
doc.table({
  cols: [0.28, 0.72],
  size: 8.2,
  head: ["Threat", "Control"],
  rows: [
    ["A student reads another student's data", "Student id comes from the session, never the request. Row Level Security on all 33 tables. Tested in `scripts/test-rls.ts`."],
    ["A student forges a score, progress or points", "No insert or update policy on those tables; only the server writes them."],
    ["Answer keys leak", "`quiz_questions` is teacher-only; questions are served without keys; marking is on the server; tests give no feedback until the end."],
    ["Prompt injection through documents or chat", "Untrusted text is wrapped in `<data>` tags; fixed system prompts; schema-constrained output; a separate verification call; refusals handled."],
    ["The tutor reveals the administrator password", "Credentials removed before chunking; administrator-only chunks excluded; regex guard before the model; prompt rule; checked by `npm run check:kb`."],
    ["Students see sources", "Sources are stored in a teacher-only table; prompts forbid citing; labels stripped; source phrases fail verification."],
    ["Service key exposed", "Server-only module and environment variable; never a `NEXT_PUBLIC_` name; never in client bundles."],
    ["Malicious or oversized uploads", "Extension allow-list, 100 MB and 15 MB limits, private buckets, one-time upload links, images identified by their first bytes."],
    ["Cross-site scripting from model text", "react-markdown with raw HTML skipped, images dropped, links shown as text; security headers (nosniff, no framing, referrer policy, permissions policy)."],
    ["Spreadsheet formula injection", "CSV cells starting with =, +, - or @ are neutralised."],
    ["Cost abuse", "Daily token budget per student, per-minute tutor limit, per-hour upload limit, all stored in the database."],
    ["Personal data sent to the AI", "Prompts contain no names or roll numbers. Participants appear as research IDs. The teacher can delete a participant's data on request."],
    ["Weak first passwords", "Random, shown once, and a change is forced at first sign-in. Teachers can reset or deactivate accounts."],
  ],
});

// ------------------------------------------------------------------------------------------------
// 8. Deployment
// ------------------------------------------------------------------------------------------------
doc.h1("8. Deployment architecture");
doc.diagram(232, "Figure 7. Three ways to run the same code. Supabase holds the data in all three.", (g) => {
  const gw = 155;
  const gx = [0, 166, 332];
  const titles = ["PRODUCTION", "LOCAL DEVELOPMENT", "DOCKER COMPOSE"];
  const apps = [
    ["Vercel", "Next.js pages, API routes, middleware"],
    ["Your computer", "npm run dev for the app, npm run worker for jobs"],
    ["Two containers", "web (standalone build) and worker"],
  ];
  const aux = [
    ["Cron or worker", "POST /api/worker/tick with a secret, or the Knowledge Base page"],
    ["Same Supabase project", "or the local stack from the CLI"],
    ["Supabase CLI stack", "npx supabase start (itself Docker)"],
  ];
  titles.forEach((t, i) => {
    g.group(gx[i], 0, gw, 158, t, { fill: i === 0 ? C.brandSoft : C.slateSoft, stroke: i === 0 ? C.brand : C.line, tc: i === 0 ? C.brand : C.muted });
    g.node(gx[i] + 8, 22, gw - 16, 56, apps[i][0], apps[i][1], { fill: C.white });
    g.node(gx[i] + 8, 92, gw - 16, 56, aux[i][0], aux[i][1], { fill: i === 0 ? C.white : C.greenSoft, stroke: i === 0 ? C.line : C.green });
    g.arrow(gx[i] + gw / 2, 78, gx[i] + gw / 2, 92);
  });
  g.rrect(0, 176, g.W, 46, { fill: C.purpleSoft, stroke: C.purple });
  g.text(8, 182, "Supabase (Postgres with pgvector, Auth, Storage) is the shared data service. The Anthropic and embedding APIs are called over HTTPS from the server only; their keys live in environment variables.", { size: 7.8, width: g.W - 16, color: C.ink });
  g.arrow(77, 158, 77, 176, { color: C.purple });
  g.arrow(243, 158, 243, 176, { color: C.purple });
  g.arrow(409, 158, 409, 176, { color: C.purple });
});
doc.h2("8.1 Environment variables");
doc.table({
  cols: [0.3, 0.12, 0.58],
  size: 8.1,
  head: ["Variable", "Secret", "Purpose"],
  rows: [
    ["`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`", "No", "Project address and publishable key; safe in the browser."],
    ["`SUPABASE_SERVICE_ROLE_KEY`", "**Yes**", "Server-only key that bypasses Row Level Security."],
    ["`SUPABASE_INTERNAL_URL`", "No", "Docker only: the address the server uses when it differs from the browser's. Signed links are rewritten for the browser."],
    ["`ANTHROPIC_API_KEY`", "**Yes**", "Model access."],
    ["`ANTHROPIC_MODEL`, `ANTHROPIC_FAST_MODEL`, `ANTHROPIC_GENERATION_MODEL`", "No", "Main, small, and optional course-generation model names."],
    ["`EMBEDDING_PROVIDER`, `EMBEDDING_API_KEY`, `EMBEDDING_MODEL`, `EMBEDDING_BASE_URL`, `EMBEDDING_DIM`", "Key: **yes**", "Pluggable embeddings; the size must equal the database column (1024)."],
    ["`TEACHER_BOOTSTRAP_EMAIL`, `TEACHER_BOOTSTRAP_PASSWORD`", "Password: **yes**", "Used once by `npm run bootstrap`."],
    ["`WORKER_SECRET`, `WORKER_BUDGET_SECONDS`", "Secret: **yes**", "Authorises cron calls; sets the length of a worker run."],
    ["`APP_BASE_URL`, `STUDENT_EMAIL_DOMAIN`", "No", "Public address; domain used for student logins."],
  ],
});
doc.h2("8.2 Setup order");
doc.bullets([
  "Create the Supabase project; run migrations `0001_schema`, `0002_functions`, `0003_rls`, `0004_grants`, `0005_lesson_extras`, `0006_default_course` in order; turn off public sign-up and email confirmation.",
  "Fill `.env.local` (or Vercel's environment settings), then run `npm run bootstrap` to create the first teacher.",
  "Start the app and a worker, upload the documents as the teacher, wait for the course to be generated, add students.",
]);

// ------------------------------------------------------------------------------------------------
// 9. Quality attributes
// ------------------------------------------------------------------------------------------------
doc.h1("9. Quality attributes and testing");
doc.h2("9.1 How non-functional goals are met");
doc.table({
  cols: [0.2, 0.8],
  head: ["Attribute", "Design response"],
  rows: [
    ["Performance on phones", "Mobile-first layout, bottom navigation, 44 px tap targets; pictures shrunk in the browser; charts loaded on demand; static diagrams as inline SVG."],
    ["Scalability", "Sized for tens of students. Search is one indexed SQL call; the job queue scales with workers. Known ceilings: analytics are computed in memory, and pgvector is comfortable up to tens of thousands of chunks."],
    ["Reliability", "Resumable jobs; fallbacks everywhere a model can fail (manual entry for results, template feedback, fixed tutor reply, retry buttons for documents)."],
    ["Accessibility", "Keyboard navigation with visible focus, labelled controls, `aria-live` chat, text descriptions for every diagram, light and dark themes with strong contrast, reduced-motion support."],
    ["Maintainability", "Business logic separated from framework code; one file per external service; plain-English comments; a message file for every screen string (language-ready, with a test that fails on a missing key)."],
    ["Observability for research", "Event log, per-call token usage, tutor audit table, extraction raw versus confirmed values, anonymous exports."],
  ],
});
doc.h2("9.2 Verification status");
doc.table({
  cols: [0.3, 0.14, 0.56],
  size: 8.2,
  head: ["Check", "Result", "What it covers"],
  rows: [
    ["TypeScript check and production build", "Pass", "Every page and API route compiles in the production build."],
    ["Unit tests (6 files, 30 tests)", "Pass", "Credential removal, chunking, quiz and four-tier logic, survey scoring, screen-text completeness, the AI wrapper against a local mock (structured output, no temperature, refusal, truncation, effort fallback)."],
    ["Row Level Security test (29 checks)", "Pass", "Students see only their data; cannot read documents, answer keys, jobs or tutor sources; cannot forge writes; visitors see nothing; teacher reads all; search hides admin-only and hidden material. Runs on in-memory Postgres."],
    ["Offline check of the four reference files", "Pass", "Extraction, credential removal (password 1111 not present in any chunk), chunk sizes, admin-only flags."],
    ["Visual check", "Pass", "Login page at phone width, all ten diagrams, parameter explorer."],
    ["Live Supabase schema", "Applied", "Migrations 0001 to 0004 run on the project; 0005 and 0006 pending; teacher account created."],
    ["Live AI flows (tutor, course, vision)", "**Not yet run**", "Need the Anthropic and embedding keys. The acceptance checklist is in `TESTING.md`."],
  ],
});

// ------------------------------------------------------------------------------------------------
// 10. Decisions
// ------------------------------------------------------------------------------------------------
doc.h1("10. Decision log, trade-offs and limits");
doc.table({
  cols: [0.24, 0.4, 0.36],
  size: 8.1,
  head: ["Decision", "Why", "Trade-off accepted"],
  rows: [
    ["One Next.js app, not separate services", "Small team and pilot; fastest path; one deploy.", "Long jobs need the job table and a worker."],
    ["Postgres for vectors, text and relations", "Hybrid search in one SQL function; one backup; RLS applies everywhere.", "Less headroom than a dedicated vector database."],
    ["Server-side marking and writes", "A student cannot forge marks or points; research data stays trustworthy.", "More API code than letting the browser write directly."],
    ["Direct browser-to-storage uploads", "Serverless request-size limit; faster on phones.", "Extra step to register the upload."],
    ["Structured outputs; no temperature or forced tool calls", "Current models reject custom sampling and forced tools; schemas make JSON reliable.", "Run-to-run variation is controlled by schemas and prompts, not temperature."],
    ["A second verification call for tutor answers", "The only practical way to enforce \"answer only from the documents\".", "About double the calls per answer and no word-by-word streaming."],
    ["Student confirms every extraction", "Accuracy and a measurable raw-versus-confirmed record for the research.", "One extra tap per upload."],
    ["Versioned course with slug-based progress carry-over", "Documents change during a pilot; students must not lose progress.", "Slugs depend on the outline step reusing names."],
    ["Administrator-only chunk flag", "Meets the rule that students never get calibration or reset steps.", "The whole troubleshooting sheet is unavailable to the tutor."],
    ["Four-tier item correct only if answer and reason are right", "Stricter, matches the misconception model.", "Scores are lower than single-tier marking."],
    ["Analytics computed in memory", "Simple to read and change; enough for tens of students.", "Would need SQL views or caching at larger scale."],
    ["Pluggable embeddings with a `none` mode", "No lock-in; testable without a key.", "Keyword-only search is weaker."],
  ],
});
doc.h2("10.1 Known limits and future work");
doc.bullets([
  "Live AI behaviour (answer quality, vision accuracy on real photos, generated-course quality) has to be validated in the pilot; the raw-versus-confirmed data is there to measure extraction accuracy.",
  "The parameter explorer's messages are general welding tendencies written for the app, not drawn from the knowledge base; a welding instructor should review them.",
  "The IMI short form and need-satisfaction wording are adaptations; check them against the ethics approval and cite the originals.",
  "Screen text is ready for translation (one message file) but only English is included; course text is generated in English.",
  "The PDF summary report is plain text; the dashboards are read-only views with no editing of generated content, by design.",
  "On Vercel's free plan course generation will not complete (60 s limit); use Pro or a separate worker.",
]);

// ------------------------------------------------------------------------------------------------
// Appendix
// ------------------------------------------------------------------------------------------------
doc.h1("Appendix. Repository layout");
doc.table({
  cols: [0.3, 0.7],
  head: ["Folder or file", "Contents"],
  rows: [
    ["`supabase/migrations/`", "`0001_schema.sql` tables; `0002_functions.sql` search and job functions; `0003_rls.sql` security rules and buckets; `0004_grants.sql` privileges; `0005_lesson_extras.sql` lesson extras and module diagrams; `0006_default_course.sql` default course and add-on lessons. `config.toml` for the local stack."],
    ["`src/app/`", "Pages and API routes: `(student)`, `(teacher)/teacher`, `(setup)`, `api`, `login`, `privacy`, `diagrams`."],
    ["`src/lib/ingest/`", "`extract.ts` (with OCR fallback), `redact.ts`, `chunk.ts`, `pipeline.ts`."],
    ["`src/lib/course/`", "`generate.ts` (job), `schemas.ts`, `normalize.ts`."],
    ["`src/lib/tutor/`, `quiz/`, `results/`", "Tutor pipeline; marking, tests, reports; extraction, review, feedback, charts data."],
    ["`src/lib/` (others)", "`llm.ts`, `embeddings.ts`, `retrieve.ts`, `jobs.ts`, `progress.ts`, `analytics.ts`, `export.ts`, `settings.ts`, `ratelimit.ts`, `students.ts`, `auth.ts`, `gamification/`, `surveys/`, `diagrams/`, `i18n/`, `supabase/`."],
    ["`src/components/`", "Shared interface, charts (`charts/`), and the ten SVG diagrams (`diagrams/`)."],
    ["`scripts/`", "`bootstrap-teacher`, `seed`, `sample-course`, `worker`, `ingest-reference-kb`, `check-reference-kb`, `test-rls`."],
    ["`tests/`", "Vitest unit tests."],
    ["`reference-kb/`", "The four reference documents used for testing."],
    ["Root", "`README.md`, `DECISIONS.md`, `TESTING.md`, `TEACHER_GUIDE.md`, `STUDENT_GUIDE.md`, `Dockerfile`, `docker-compose.yml`, `vercel.json`, `.env.example`."],
  ],
});

// ------------------------------------------------------------------------------------------------
// Fill the contents page and add page numbers
// ------------------------------------------------------------------------------------------------
{
  const p = tocPage;
  p.drawRectangle({ x: M.l, y: A4[1] - M.t - 4, width: 5, height: 24, color: C.brand });
  p.drawText("Contents", { x: M.l + 14, y: A4[1] - M.t, size: 19, font: doc.f.bold, color: C.ink });
  let y = A4[1] - M.t - 42;
  for (const h of doc.heads) {
    if (h.level === 1) {
      y -= 8;
      p.drawText(clean(h.text), { x: M.l, y, size: 10.5, font: doc.f.bold, color: C.ink });
    } else {
      p.drawText(clean(h.text), { x: M.l + 16, y, size: 9, font: doc.f.reg, color: C.muted });
    }
    const label = String(h.page);
    const lw = doc.f.reg.widthOfTextAtSize(label, 9.5);
    p.drawText(label, { x: M.l + W - lw, y, size: 9.5, font: h.level === 1 ? doc.f.bold : doc.f.reg, color: C.ink });
    y -= h.level === 1 ? 16 : 13.5;
  }
}
const pages = pdf.getPages();
pages.forEach((p, i) => {
  if (i === 0) return;
  p.drawLine({ start: { x: M.l, y: 40 }, end: { x: M.l + W, y: 40 }, thickness: 0.5, color: C.line });
  p.drawText("GMAW Learning Lab  |  Architecture and System Design", { x: M.l, y: 28, size: 8, font: doc.f.reg, color: C.muted });
  const label = `Page ${i + 1} of ${pages.length}`;
  p.drawText(label, { x: M.l + W - doc.f.reg.widthOfTextAtSize(label, 8), y: 28, size: 8, font: doc.f.reg, color: C.muted });
});
pdf.setTitle("GMAW Learning Lab: Architecture and System Design");
pdf.setAuthor("GMAW Learning Lab project");
pdf.setSubject("Architecture and system design of the GMAW Learning Lab web app");
fs.writeFileSync(OUT, await pdf.save());
console.log(`Wrote ${OUT} (${pages.length} pages)`);
