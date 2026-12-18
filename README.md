# GMAW Learning Lab

A gamified, AI-supported learning app for **Gas Metal Arc Welding (GMAW)**, built for undergraduate mechanical engineering students who practise on the **AT Weldsim** AR welding simulator. It is the tool for a final-year research project ("Development and Pilot Evaluation of a Gamified RAG-Supported AR Welding Learning Module").

What it does, in one paragraph: the teacher uploads documents once (machine manual, safety sheet, welding handbooks). The app builds a course from them automatically (lessons, quizzes, machine exercise briefs, pre/post tests, misconception items), checks the course against the documents, and gives students an AI tutor that answers only from those documents. After each exercise the student photographs the simulator's Analysis screen; the app reads the numbers, charts them, and gives feedback. Every action is logged for the research, and exports use anonymous IDs.

## Contents

1. [What you need](#1-what-you-need)
2. [Set up Supabase (database, login, storage)](#2-set-up-supabase)
3. [Configure and run on your computer](#3-configure-and-run-on-your-computer)
4. [Load the reference documents](#4-load-the-reference-documents)
5. [Deploy to Vercel](#5-deploy-to-vercel)
6. [Background jobs (important)](#6-background-jobs)
7. [Docker alternative](#7-docker-alternative)
8. [Commands](#8-commands)
9. [How the project is organised](#9-how-the-project-is-organised)
10. [Cost and limits](#10-cost-and-limits)
11. [Troubleshooting](#11-troubleshooting)

Other files: [DECISIONS.md](DECISIONS.md) (plan and every design choice), [TESTING.md](TESTING.md) (acceptance checklist), [TEACHER_GUIDE.md](TEACHER_GUIDE.md), [STUDENT_GUIDE.md](STUDENT_GUIDE.md).

---

## 1. What you need

| Item | Why | Notes |
|---|---|---|
| Node.js 20 or newer | runs the app and scripts | `node -v` |
| A Supabase project | database, login, file storage | free tier is enough to start |
| An Anthropic API key | tutor, course generation, reading screenshots | `ANTHROPIC_API_KEY` |
| An embeddings key (Voyage AI, or any OpenAI-compatible provider) | search over the documents | optional for a first test: set `EMBEDDING_PROVIDER=none` to use keyword search only |
| A Vercel account (to publish) | hosting | Vercel **Pro** is recommended, see [section 6](#6-background-jobs) |

## 2. Set up Supabase

1. Create a project at supabase.com. Note three values from **Project Settings > API**: the project URL, the `anon` key, and the `service_role` key. The `service_role` key is a secret: never put it in browser code or commit it.
2. Open **SQL Editor** and run the four files in `supabase/migrations/`, **in this order**:
   1. `0001_schema.sql` (tables)
   2. `0002_functions.sql` (search and job functions)
   3. `0003_rls.sql` (Row Level Security and the two storage buckets)
   4. `0004_grants.sql` (lets the server and signed-in users use the tables; without it you get "permission denied for table")
   5. `0005_lesson_extras.sql` (adds the columns for lesson infographics, check questions and each module's interactive diagrams)
   6. `0006_default_course.sql` (the permanent default course, add-on lessons for uploaded documents, and document-limited search)

   (If you use the Supabase CLI, `npx supabase link` then `npx supabase db push` does the same.)
3. In **Authentication > Providers > Email**, switch **off** "Allow new users to sign up" and **off** "Confirm email". Teachers create student accounts; nobody signs up alone.
4. In **Storage**, check that the buckets `kb-documents` and `submissions` exist (the migration creates them). Documents can be up to 100 MB; Supabase's free plan caps uploads at 50 MB project-wide, so raise **Storage > Settings > Upload file size limit** on a paid plan if you need larger files.
5. The vector size is **1024** (matches `voyage-3`). If you use another embedding model, change `vector(1024)` in `0001_schema.sql` and `0002_functions.sql` **before** running them, and set `EMBEDDING_DIM`.

## 3. Configure and run on your computer

```powershell
cd "GMAW app"
npm install
copy .env.example .env.local
```

Open `.env.local` and fill it in (every variable is explained inside the file):

| Variable | What to put |
|---|---|
| `ANTHROPIC_API_KEY` | your key |
| `ANTHROPIC_MODEL` | main model, default `claude-opus-5-5` |
| `ANTHROPIC_FAST_MODEL` | cheaper model for small calls, default `claude-haiku-5-5` |
| `EMBEDDING_PROVIDER` / `EMBEDDING_API_KEY` / `EMBEDDING_MODEL` | `voyage` + key + `voyage-3`, or `openai` + key + model (+ `EMBEDDING_BASE_URL`), or `none` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | from step 2 |
| `APP_BASE_URL` | `http://localhost:3000` for now |
| `TEACHER_BOOTSTRAP_EMAIL`, `TEACHER_BOOTSTRAP_PASSWORD` | the first teacher login (password at least 8 characters) |
| `WORKER_SECRET` | any long random text (used by cron and the worker) |

**Testing with Groq instead of Anthropic (temporary).** Add these to `.env.local` and restart the app:

```
LLM_PROVIDER=groq
GROQ_API_KEY=<your Groq key>
GROQ_MODEL=<a text model from console.groq.com/docs/models>
GROQ_VISION_MODEL=<a model that accepts images>
EMBEDDING_PROVIDER=none
```

Groq has no embeddings, so search uses keywords only. Scanned-PDF reading is skipped, and screenshot reading
and the tutor will be less accurate than with Claude. Use it for testing with no real student data. To go
back to Claude, delete the `LLM_PROVIDER` line. The Groq code is in `src/lib/llm-groq.ts` and the lines marked
`TEMPORARY: GROQ`; remove them when testing is done (the full list is at the top of that file).


**The tutor and the default course.** After `npm run course:load`, run this once so the tutor can answer from the
hand-written lessons (it needs no AI key; quizzes and tests are left out on purpose):

```powershell
npm run course:index
```

It is safe to run again whenever the course text changes. Uploading the four reference PDFs as well is optional.


Create the first teacher and start the app:

```powershell
npm run bootstrap     # creates the teacher login and prepares storage
npm run dev           # http://localhost:3000
```

Sign in at `/login` with the teacher e-mail and password. In a second terminal you can run `npm run worker` to process background jobs, or just keep the **Knowledge Base** page open (it nudges the worker while work is in progress).

**Try it with demo accounts (optional):** `npm run seed` creates a demo teacher and three demo students and writes their logins to `credentials-demo.csv` (git-ignored). `npm run seed -- --sample-course` also installs a tiny hand-written sample course so you can click through the student screens without using the AI. The real course always replaces it.

## 4. Load the reference documents

The four reference files are in `reference-kb/`. Two ways to load them:

* **As the teacher (the real workflow):** open **Knowledge Base**, drag the files in. Watch each document move through *Queued, Reading, Splitting, Indexing, Ready*. When all are ready, "Course status" shows the course being generated and then ready.
* **From the command line (for testing):**
  ```powershell
  npm run check:kb                         # offline check: text, credential removal, chunking (no keys needed)
  npm run ingest:reference -- --no-course  # loads and indexes the files, skips the (paid) course generation
  npm run ingest:reference                 # loads, indexes and builds the DEFAULT COURSE (paid: uses the AI model)
  ```

The troubleshooting sheet contains the machine's administrator password. With **Remove credentials** on (the default) it is removed *before* anything is stored. `npm run check:kb` and `ingest:reference` both verify this.

## 5. Deploy to Vercel

1. Push the project to a Git repository (the `.gitignore` already excludes secrets and the demo credentials) and import it in Vercel. The framework is detected automatically.
2. In **Project > Settings > Environment Variables**, add every variable from `.env.local`. Set `APP_BASE_URL` to your live address. Set `WORKER_BUDGET_SECONDS` to your plan's function limit minus about 15 seconds (`240` on Pro).
3. Deploy. Then, on your computer with the **same** values in `.env.local`, run `npm run bootstrap` once (it talks to your Supabase project directly).
4. Open the live site, sign in as the teacher, add students, upload documents.

## 6. Background jobs

Reading a 100-page PDF and generating a whole course take minutes, longer than a normal web request. The app therefore splits the work into small resumable steps stored in a `jobs` table. A job is advanced by any of these:

* the request that created it (it keeps working after the response is sent),
* the **Knowledge Base** page while it is open,
* `npm run worker` on any computer or server that stays on,
* a cron call: `POST https://your-site/api/worker/tick` with the header `x-worker-secret: <WORKER_SECRET>` (for example from cron-job.org every 5 minutes).

If a run is cut off, the job is picked up again automatically after 8 minutes. **On Vercel's free Hobby plan functions stop after about 60 seconds**, which is too short for course generation. Use Vercel Pro, or run `npm run worker` on your own computer (it works against the same Supabase project), or use the Docker worker below.

## 7. Docker alternative

`docker-compose.yml` runs the website and the worker in containers, against a Supabase you start with `npx supabase start` (the official local stack, also Docker). The comments at the top of `docker-compose.yml` give the exact steps. The `supabase/config.toml` file configures that local stack.

## 8. Commands

| Command | What it does |
|---|---|
| `npm run dev` | run the app for development (fast Turbopack compiler; `npm run dev:webpack` is the older one) |
| `npm run serve` | build and run the **production** version: much faster to click around in than `dev`, best for demos and speed checks |
| `npm run build` / `start` | build, then serve a built app |
| `npm run timing` | times the database calls a page load makes |
| `npm run bootstrap` | create the first teacher; safe to repeat |
| `npm run seed [-- --sample-course]` | demo teacher, 3 demo students, optional sample course |
| `npm run worker` | process background jobs continuously |
| `npm run check:kb` | offline check of ingestion on `reference-kb/` |
| `npm run ingest:reference [-- --no-course]` | load `reference-kb/` as the default course documents and build the default course |
| `npm run course:load [-- --dry-run]` | load the hand-written default GMAW course (no AI key needed) |
| `npm run course:checklist` | build `docs/Instructor_Review_Checklist.pdf`, a read-through checklist for the welding instructor |
| `npm run check:setup` | check settings (set or missing only) and that every migration is applied |
| `npm test` | unit tests (redaction, chunking, quiz logic, surveys, text keys, AI wrapper) |
| `npm run test:rls` | proves Row Level Security rules on an in-memory database |
| `npm run typecheck` | TypeScript check |

## 9. How the project is organised

```
supabase/migrations/   database: tables, search/job functions, security rules (run in order)
src/app/               pages and API routes (Next.js App Router)
  (student)/           student screens: home, learn, results, tutor, profile, tests, practice, surveys
  (teacher)/teacher/   teacher screens: knowledge base, course preview, analytics, students, settings
  (setup)/             first sign-in: choose password, consent
  api/                 server endpoints (auth, tutor, quiz, submissions, teacher tools, worker)
src/lib/
  llm.ts               the only code that calls the AI model
  embeddings.ts        pluggable embedding provider
  retrieve.ts          hybrid search (vectors + keywords) and re-ranking
  ingest/              text extraction (with OCR fallback), credential removal, chunking, pipeline
  course/              AI course generation, fact-check pass, clean-up rules
  tutor/               the tutor: classify, retrieve, answer, verify, log
  quiz/                marking, four-tier logic, tests, misconception report
  results/             reading the Analysis screen, review, feedback, charts data
  gamification/        points, levels, badges, streaks
  surveys/             SUS, NASA-TLX, IMI, need satisfaction and their scoring
  analytics.ts export.ts   teacher dashboard data, CSV and PDF exports
  i18n/                all screen text (en.ts) ready for other languages
src/components/        shared interface pieces, charts, diagrams (inline SVG)
scripts/               bootstrap, seed, worker, reference ingest, checks, RLS test
tests/                 automated tests
reference-kb/          the four reference documents for testing
```

Each code file starts with a plain-English comment saying what it is for.

## 10. Cost and limits

* The expensive step is **course generation** (many AI calls, run once per knowledge-base change). The cheaper models are used for small classification calls.
* Per student, there is a **daily token budget** (default 200,000) plus per-minute limits on tutor questions and per-hour limits on uploads. All are in **Teacher > Settings**.
* Pictures are shrunk in the browser (about 1.6 MB each) before upload.

## 11. Troubleshooting

| Problem | Likely cause and fix |
|---|---|
| Teacher sign-in says wrong password | Run `npm run bootstrap` again with the right values in `.env.local`. It keeps an existing login; reset the password in the Supabase dashboard if needed. |
| A document stays on "Queued" | No worker is running. Open the Knowledge Base page, or run `npm run worker`. |
| A document shows "Failed" | Read the message under it. Press **Retry**. Scanned PDFs need the Anthropic key (the OCR fallback). |
| "Embedding size is N but the database expects 1024" | The embedding model returns a different vector size. Use a 1024-size model or change the column size (see step 2.5). |
| Tutor always says "I don't have that in the course material yet" | The course has no ready documents, or the document is hidden, or embeddings failed and keyword search found nothing. Check Knowledge Base status and `EMBEDDING_*` settings. |
| Upload of a result photo is rejected | The picture does not show the Analysis screen. Follow the on-screen tips (straight on, no glare, whole screen). The student can also type the numbers in. |
| Images do not show on the review page (Docker) | Set `SUPABASE_INTERNAL_URL` as described in `docker-compose.yml`. |
