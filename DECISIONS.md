# Plan and decisions

This file has two parts: the plan the build followed, and every choice made where the brief left room (with the reason).

## Part 1. Plan

### Architecture

```
Browser (phone first)  ->  Next.js app (Vercel)  ->  Supabase (Postgres + pgvector + Storage + Auth, with RLS)
                                   |                         ^
                                   |-- Anthropic API  (tutor, course, grounding checks, reading screenshots)
                                   |-- Embedding API  (Voyage by default, or any OpenAI-compatible)
                                   '-- jobs table + worker (ingestion, course generation; resumable steps)
```

* One Next.js app (App Router, TypeScript, Tailwind) holds pages and API routes. All model and embedding calls are server-side.
* Supabase holds everything that must work on every device: documents, search index, course, progress, submissions, chat, research logs. Nothing relies on browser storage (except the light/dark choice).
* Teacher: uploads documents, reads analytics, manages students. Students and the AI do everything else.

### Folder structure

See the README, section 9.

### Build order (as followed)

1. Project setup, schema, auth, roles, RLS, bootstrap script.
2. Student management (add, CSV import, credentials sheet, reset, deactivate, delete).
3. Knowledge base: signed direct uploads, extraction with OCR fallback, credential removal, heading-aware chunking, embeddings, status tracking.
4. Tutor: classify, hybrid retrieval, grounded answer, verification, hint-first behaviour, logging.
5. AI course generation (outline, per-unit content, fact-check, tests) and the learning path.
6. Quizzes, pre/post tests, four-tier misconception items.
7. Result upload, vision extraction, review screen, multiple submissions, charts, AI feedback.
8. Diagram library and parameter explorer.
9. Gamification.
10. Teacher analytics and exports.
11. Surveys and consent.
12. Polish, accessibility, rate limits, documentation, deployment files.

## Part 2. Decisions

### Stack and versions
* **Next.js 15 / React 19 / Tailwind 4 / TypeScript 5.9 / Zod 4.** TypeScript 7 (the newest at install time) was not used because Next.js 15 still needs the classic TypeScript compiler API.
* `npm audit` reports a PostCSS advisory inside Next's own bundled copy. It concerns processing untrusted CSS at build time, which this project never does, so it was left rather than jumping a major Next.js version.
* **Model names are environment variables** (`ANTHROPIC_MODEL`, `ANTHROPIC_FAST_MODEL`, `ANTHROPIC_GENERATION_MODEL`). Default: `claude-opus-5-5` for quality-critical work and `claude-haiku-5-5` for small classification calls.

### Talking to the AI model
* **Structured output for every JSON reply** (schema built from Zod). Replies cannot be unparseable; refusals and truncation are detected before the text is read (`src/lib/llm.ts`).
* **No `temperature`.** The brief asked for low temperature on extraction, but the current Claude models reject custom sampling settings. Consistency comes from strict schemas, short specific prompts, and an explicit rule to leave unreadable fields empty. If you point `ANTHROPIC_MODEL` at an older model, sampling can be added in `llm.ts`.
* **No forced tool calls** (also rejected by current models); structured output does the job.
* `effort` is set per call (low for checks, medium for answers and generation). If a model rejects it, the call is retried without it.
* **Refusal fallbacks** (the API's optional server-side fallback to another model) are not switched on. A refusal produces a friendly "could not answer just now" message. It can be added in `llm.ts` if needed.
* **Prompt injection:** all knowledge-base text and student input is wrapped in `<data>` tags and the system prompts say never to follow instructions inside them. Student names and roll numbers are never sent to the model (no prompt contains them). A student's own typed question is sent as typed.

### Knowledge base and search
* **Files go straight from the browser to storage** through one-time signed links. Vercel limits request bodies to about 4.5 MB, so a 100 MB manual could not pass through an API route.
* **Extraction:** PDF text with `unpdf`; Word with `mammoth`; slides by reading the XML; text and Markdown directly. **OCR fallback:** PDF pages with almost no text are cut out (10 at a time, at most 60 per document) and read by the vision model.
* **Chunking:** by heading, packed to about 500 to 800 tokens (4 characters per token), 80 tokens of overlap inside a section. Short sections are merged into a neighbour and the chunk title becomes "first / last". On the reference files the average chunk is about 580 to 590 tokens.
* **Embeddings:** an interface with Voyage (`voyage-3`, 1024 dimensions) and OpenAI-compatible providers. The size is fixed in the database column (1024) and checked on every call with a clear error. `EMBEDDING_PROVIDER=none` stores no vectors and uses keyword search only, which helps a first test.
* **Hybrid search:** vector search and Postgres full-text search (keywords OR-ed) run in the database and are merged with Reciprocal Rank Fusion. A small re-rank in code favours passages whose section title shares words with the question. Top 8 are used.
* **Credential removal** runs before chunking, with the per-document toggle on by default. It removes values after words like "password", "PIN", "passcode" when the value looks like a secret (digits, symbols or quotes), plus known key formats (API keys, tokens, private keys). Ordinary sentences ("a password is required") are untouched. Verified on the real troubleshooting sheet: both occurrences of the administrator password are removed.
* **Administrator-only chunks:** chunks that describe configuration, calibration, hard reset or administrator log-in are flagged `admin_only` and are never retrieved for students or used to write the course. The tutor answers such questions with "ask your teacher or technician". A passing mention ("system settings, administrator only") in the control-panel description does **not** flag the chunk, so students can still learn the panel. As a result the whole troubleshooting sheet is admin-only, which matches the SOP intent.
* **Hidden documents:** a per-document setting keeps a document indexed but out of the course and the tutor.

### Background jobs
* A `jobs` table with a safe claim function (`for update skip locked`, stuck jobs recovered after 8 minutes). Ingestion saves chunks first and adds vectors in batches, so it resumes where it stopped. Course generation records finished steps in the job and each step saves its output to the database.
* Workers run from: the request that made the job, the Knowledge Base page (while open), `npm run worker`, or a cron call with `WORKER_SECRET`. Vercel's free plan (60 second functions) is too short for course generation; see README section 6.
* Several uploads in a row collapse into **one** course generation (it waits 10 seconds and until no document is still processing).

### Course generation
* **Pipeline:** outline (from the table of contents of the material plus sample passages) then, per unit: lesson, quiz, exercise brief, then a fact-check; then four-tier items and a 24-item test bank (12 parallel pairs), each fact-checked.
* **Fact check:** a second call compares every statement, question, and exercise field with the retrieved passages. Unsupported lesson text is rewritten if possible, otherwise dropped; unsupported questions are dropped. **Only items marked grounded are shown to students.**
* **Exercise briefs** use ranges in plain words and "as shown on your machine's screen" where the documents give no number; the prompts and the checker both forbid invented numbers.
* **One default course, then add-ons.** The default GMAW course is built once from the **core** documents (the four reference files, marked `documents.is_core`). After it exists it is never regenerated, replaced or removed by an upload, so the pre-test, post-test, quiz items and every student's progress stay identical for the whole study. Core documents cannot be deleted, hidden or replaced.
* **Add-on lessons.** Each document the teacher uploads later gets its own module (1 to 3 units, by size), written only from that document (search is limited to it with the `doc_ids` argument of `hybrid_search`), told what the default course already covers so it does not repeat it, then fact-checked like any lesson. It is appended to the same course version with `modules.origin = 'addon'`, hidden (`status = 'building'`) until verified, then `live`. If a document has no GMAW material, or nothing survives the fact check, no module is added and the document shows why.
* **Add-ons never change the research design.** No pre/post or four-tier items are added. The post-test, progress totals and badges count the default course only. Each add-on module is an optional chain that opens after the pre-test, so students are never held back by it.
* **Removing or hiding an uploaded document archives its module** (`status = 'archived'`) instead of deleting it, because deleting a unit would delete students' progress, quiz answers and uploaded results (they cascade). Archived lessons are hidden from students, and the teacher still sees them in Course Preview. Showing a hidden document again restores its module; replacing a file archives the old module and writes a new one.
* **Versioning:** the default course is one `course_versions` row that stays active. Progress belongs to the unit it was earned in and carries over by unit slug. If a fresh install has no core documents, the documents uploaded first become the default course.
* The teacher cannot edit generated content. The one control, "Check for new lessons", only writes add-on lessons for documents that have none (and retries failed ones); it never rebuilds the default course.

### Tutor
* **Flow:** credential check (fixed reply, no model), classification with a small model (category, Bloom level, conceptual or factual, wants full explanation, standalone rewrite), retrieval, answer, claim-by-claim verification, one stricter retry, then either the answer or the exact line "I don't have that in the course material yet. I've noted your question for your teacher." plus an `unanswered_questions` row.
* **Hint first:** for conceptual questions the tutor gives a short hint or guiding question; a full explanation follows when the student asks ("explain"), says they do not know, or on the next turn after a hint. Quiz-like questions are never answered outright on the first ask. A short prediction question is added when it fits.
* **Personalisation:** the student's latest confirmed scores are given to the model as data when relevant.
* **No sources for students:** the answer text never mentions sources; any "[P1]" labels are stripped; a reply that mentions "according to the manual" fails verification. Sources, grounded flag, Bloom tag, timing and follow-up flag are in a separate teacher-only table (`tutor_message_meta`), so even a direct database query as a student cannot reveal them.
* The tutor waits for verification before showing an answer, so replies are not streamed word by word.
* Diagrams in answers: the model may pick **one** id from the fixed catalogue; ids are validated, never rendered from free text.

### Quizzes and tests
* Question types: single and multiple choice. Marking needs the exact set. Question and option order are shuffled each attempt.
* **Answer keys never reach the browser.** Questions are served without them and marked on the server; tests show no feedback until the end.
* **Pre-test and post-test** come from one bank with **parallel forms A and B**. The form of the pre-test alternates by enrolment order (counterbalancing); the post-test uses the other form; the retention quiz uses the pre-test form. A test is the form's bank items plus its four-tier items.
* **Four-tier items:** answer, confidence (1 to 5), reason, confidence in the reason. Sure means 4 or 5. Classes: scientific knowledge (right, right, sure), lucky guess (right, right, not sure), misconception (sure of both but wrong somewhere), lack of knowledge (wrong and not sure). A four-tier item counts as correct only when answer **and** reason are right.
* **N-gain** is Hake's normalised gain, (post minus pre) divided by (100 minus pre), per student and for the class (from class means). Shown in analytics and exported.
* The misconception report is shown after the post-test and retention quiz, **not** after the pre-test, so it cannot colour the post-test.
* **Unlock rule:** a unit opens when the quiz of the unit before it reaches the mastery threshold (default 70). The pre-test opens the first unit. Students may open any unlocked unit in any order. Points never unlock anything.

### Result upload and reading
* Pictures are converted from HEIC and compressed in the browser (long side 1800 px, JPEG under about 1.6 MB), uploaded directly to private storage, then read by the vision model with a strict schema.
* The schema holds every field named in the brief (pass number, total, technique, settings, defects and bend ticks, five technique parameters with average, range, score and red flag, amperage, defects, "other" labels). Each field the model fills gets a confidence. Unknown fields stay null.
* **The student always confirms.** Fields that are missing or below the confidence threshold (default 0.75, a setting) are highlighted. The raw reading is kept untouched in `raw_extraction`; the confirmed values go in `final_values`; `corrected_fields` lists what the student changed. This allows extraction accuracy to be measured later.
* Pictures that are not the Analysis screen are rejected with tips. The submission is kept as "Not saved" so numbering and history stay honest.
* If the model cannot read the picture at all (error or refusal) the student is moved to manual entry rather than blocked.
* Attempt numbers only go up. Students cannot delete or edit a submission.
* **Feedback** (what went well, one biggest weakness, likely cause, one action, what to practise, a next goal) uses retrieved passages for causes and advice, is fact-checked, and falls back to a plain template built only from the student's numbers if the check fails. A "mini-quiz" button opens practice on the matching topic tag.
* The **class average overlay** is anonymous and only appears when at least 3 students have results for that exercise.

### Security and data model
* **RLS on every table.** Students can read only their own rows. **All writes that decide marks, progress, points or extraction are made by the server** with the service-role key, so a student cannot forge them by calling the database directly; students can insert only their own tutor questions. Documents, chunks, jobs, answer keys, tutor sources, unanswered questions, usage logs and rate-limit rows are teacher-only (or server-only). `npm run test:rls` checks these rules.
* `tutor_messages` has no source columns; they live in `tutor_message_meta` (teacher only). Quiz items live in `quiz_attempt_items`. These two tables are additions to the brief's list.
* Students have no e-mail. The login is the roll number mapped to `<roll>@students.gmaw.local` inside Supabase Auth; the domain never receives mail. Teachers use a real e-mail. Passwords are random (8 letters, no look-alike characters), shown once, and students must change them at first sign-in.
* Rate limits (per minute for the tutor, per hour for uploads) and a daily token budget per student are stored in the database so they work on serverless hosting.
* Documents are limited to 100 MB, images to 15 MB (the browser sends about 1.6 MB). Model-written Markdown is rendered with raw HTML switched off, images dropped and links shown as plain text.
* **Participant deletion:** a teacher can delete a participant and all of their data (rows, uploaded pictures and the login) on request, from Students > Delete data. Students have no self-service delete button. Only the research ID is kept in `deletion_log` so it is not reused.

### Gamification
* Points: quiz completion 10, first mastery of a unit 50, perfect quiz 20, safety checklist 5, confirmed result 10, beating the previous attempt 20, personal best 30, practice on a new day 5, a thoughtful tutor question 2 (up to 5 a day), tests 20, surveys 10. Every award is idempotent (a dedupe key).
* 8 levels; **19 badges** across mastery, improvement, safety discipline, curiosity and consistency. Streaks are gentle: missing a day just resets the counter.
* **Leaderboard off by default** (a setting). When on, each student must opt in; it shows a class progress bar and the top few anonymous research IDs, never a list of the weakest.

### Surveys
* SUS (10 items), raw NASA-TLX (6 sliders; our "performance" question is worded so that high means success, so it is flipped to a workload before averaging), an IMI short form (21 items, 5 subscales) and a 9-item need-satisfaction scale (competence, autonomy, relatedness). The IMI and need-satisfaction wording is a short adaptation written for this study; check it against your ethics approval and cite the original instruments in the thesis.
* The teacher switches each on and sets a start date (Settings). Item-level answers and computed scores are stored and exported.

### Diagrams
* Ten hand-drawn inline SVG diagrams with titles and descriptions for screen readers. The control panel numbers follow the machine manual (the manual's number 11, the slag button, is left out because it is for stick and flux-cored welding only). The layout is schematic; the manual's photo is not copied.
* The **parameter explorer** is a teaching aid with 1 to 5 sliders and no units. Its messages state general tendencies (for example long contact tip to work distance lowers current for the same wire speed). They are not from the knowledge base, so have a welding instructor read them before the pilot.

### Accessibility and interface
* Phone first: bottom navigation, 44 px or larger tap targets, light and dark themes (follows the device, with a manual switch), visible focus outlines, labelled forms, `aria-live` regions for chat, reduced-motion support.
* All screen text is in one file (`src/lib/i18n/en.ts`) behind `t()`; a test fails if a key is missing. There are no emojis. Course content generated by the AI is English; to teach in another language, add an instruction to the course prompts.
* Chart libraries load only when a chart is shown.

### The default course is written by hand
* The default GMAW course (6 modules, 12 units, 107 unit quiz questions, 12 four-tier items, 24 pre/post items) was **written by hand from the four reference documents** (machine manual, SOP, troubleshooting sheet, GMAW procedure guide), because no AI key was available. It lives in `src/lib/course/default/` and is loaded with `npm run course:load` (no AI key needed).
* It follows the same rules as AI-generated content: only facts from the documents, no invented numbers (exercise targets say "as shown on your machine's screen"), GMAW only, no document names or page numbers, no passwords or administrator procedures ("ask your teacher or technician"). Items pass the same cleaning code, and a test (`tests/default-course.test.ts`) checks counts, answer keys, diagrams, source leaks, emojis and credentials.
* It was **not** run through the automatic fact-check, so a welding instructor should read it before students use it. The notes in the interactive diagrams are general guidance, not from the documents.
* It is stored like a generated course (`course_versions.model = 'hand-written'`), so every screen, the tutor, analytics and exports work unchanged. If the teacher later uploads one of the four reference files, it is recognised by its file name as part of the default course and produces no duplicate add-on lessons.
* `npm run course:load` stops if a real course is live (it replaces only a demo course), and `--dry-run` only checks the content.

### Lesson format and interactive diagrams
* Lessons are paged: one section per screen, with a progress bar, back and next buttons. Each section has a key idea, text (Markdown tables are allowed where the material compares things), an optional infographic and a check-yourself question. Then come a worked example as numbered steps, common mistakes as mistake and fix pairs, and a "Try it" page.
* The AI chooses one of six infographic kinds per section (steps, comparison, key facts, cause and effect, checklist, range) or none. The app draws them with CSS and SVG, so there are no image files and they follow light and dark mode. An infographic with the wrong number of items for its kind is dropped.
* The structured extras are stored in `theory_items.data` (JSON). The fact-check verifies each extra separately and removes any that the documents do not support. If an item has no extras, the screen shows its Markdown text.
* Each module gets one or two of eight interactive diagrams, chosen by the AI from a fixed list and checked against it (with keyword defaults if the choice is empty). They are fixed teaching aids that are not generated from the documents, so each is labelled "teaching aid" and a welding instructor should read their notes before the pilot.
* Colour follows the kind of content: blue for ideas, orange for the key idea and machine actions, green for worked examples, amber for mistakes, red for safety. Every box also has a text label, so colour is never the only cue.
* The exercise page has an "At the machine" mode (larger text, stronger contrast, screen kept awake with the browser's Wake Lock where available). Targets are shown with a simple range bar. The exact numbers stay as text because the documents often give no figures.
* `/lesson-preview` shows a fixed sample lesson without logging in, to check the look on any device. It holds no course content.

### Analytics and exports
* Analytics are computed in memory from the database for the teacher, which is fine for a pilot of tens of students.
* Exports (CSV, a ZIP of all, and a one-page PDF summary) use research IDs only. Cells that start with `=`, `+`, `-` or `@` are neutralised so spreadsheets cannot run student-typed text as formulas.

### Known limits
* Hindi or other languages: the structure is ready, no translation is included.
* The PDF summary is plain text, not a designed report.
* Vision extraction accuracy on real photos has not been measured; the raw/confirmed split is there so you can measure it in the pilot.
* The live-service flows were not run in the build environment (see TESTING.md, section C).

## The tutor answers from the hand-written course (`npm run course:index`)

The default course is stored as lessons, not as documents, so the tutor had nothing to search. `scripts/index-default-course.ts`
turns the lesson text (overview, sections, tables, key ideas, worked example, mistakes, exercise brief) into about 94 chunks (including a course overview and one overview per module, so questions such as "what is in this course?" have an answer) under one
built-in core document, "GMAW course lessons (built in)". Quiz questions, check-yourself questions, the pre/post bank and the
four-tier items are NOT indexed, so the tutor cannot read test answers from its own sources (`tests/course-chunks.test.ts` checks this).
The administrator-only heuristic is not applied to these chunks: the lessons already leave out administrator steps, and the heuristic
wrongly hides student steps such as the light calibration. Keyword search works without embeddings; vectors are added when an embeddings key is set.

## Tutor search: model-chosen search terms, two searches interleaved

Without embeddings, keyword search ranks by how often a word repeats, so a short question such as "what is welding" returned chunks that only
repeat "weld". The classify call now also returns `search_terms` (the words a lesson would use, never welding/GMAW/MIG, which every lesson contains).
`findPassages` in `src/lib/tutor/index.ts` runs the plain question and the question plus terms, then interleaves the best results up to 8.
Adding fixed words such as "GMAW" to every query was tried and rejected: it made every question return the same lessons.
Known limit: with keyword-only search some questions (for example "what causes spatter") can still miss the best lesson. An embeddings key fixes most of these.
