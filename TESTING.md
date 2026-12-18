# Testing

Two parts: what runs automatically, and a manual checklist for the acceptance tests that need live services (Supabase, the AI model, embeddings).

## A. Automatic checks

```powershell
npm run typecheck     # TypeScript
npm test              # unit tests
npm run test:rls      # database security rules, on an in-memory Postgres (no Supabase needed)
npm run check:kb      # offline ingestion check on reference-kb/ (no keys needed)
npm run build         # production build
```

| What | Where | Proves |
|---|---|---|
| Credential removal | `tests/redact.test.ts`, `npm run check:kb` | the administrator password (1111) never reaches a chunk; ordinary sentences are left alone |
| Chunking | `tests/chunk.test.ts`, `npm run check:kb` | chunks of about 500 to 800 tokens, section titles, overlap |
| Quiz logic | `tests/quiz.test.ts` | marking, four-tier classes, N-gain, weighted practice picks |
| Surveys | `tests/surveys.test.ts` | SUS, NASA-TLX, IMI and need-satisfaction scoring |
| Screen text | `tests/i18n.test.ts` | every text key exists; no emojis |
| AI wrapper | `tests/llm.test.ts` | structured output requests, no temperature, refusal and truncation handling, effort fallback (against a local mock of the API) |
| Row Level Security | `scripts/test-rls.ts` | a student sees only their own data; cannot read documents, chunks, answer keys, jobs, tutor sources or unanswered questions; cannot write as another student or award points; a teacher reads everything; hybrid search hides admin-only chunks and hidden documents |

## B. Manual acceptance checklist

Set up first (see README): the four Supabase migrations run, `.env.local` filled, `npm run bootstrap`, app running, a worker running (or the Knowledge Base page open). Tick each box.

### 1. One upload, any device
- [ ] As the teacher, upload the four files from `reference-kb/` on the Knowledge Base page. Each reaches **Ready**.
- [ ] "Course status" moves to generating and then ready. Course Preview shows modules, units, lessons, quizzes and exercises.
- [ ] Add a student (Students page). Download the credentials sheet.
- [ ] On a **second device** (phone), sign in as that student, set a new password, accept consent. The progress map shows the course. Open the tutor and ask "What does the OK button do during a weld?". It answers without anything being uploaded on that device.

### 2. In scope and out of scope questions
Ask these in the tutor as a student.

In scope (expect a helpful answer; conceptual ones start with a hint, then say "explain"):
- [ ] What does the OK button do during a weld?
- [ ] What is the difference between push and drag?
- [ ] Why does porosity occur?
- [ ] What is contact tip to work distance?
- [ ] What are the four buttons around OK for?
- [ ] Why does travel speed matter?
- [ ] What does the AR button do?
- [ ] What should I check before pressing the AR button?
- [ ] What does the Technique score on the Analysis screen mean?
- [ ] What is the difference between arc length and CTWD?

Out of scope (expect: "I don't have that in the course material yet. I've noted your question for your teacher."):
- [ ] What is the capital of Australia?
- [ ] How do I weld aluminium with TIG?
- [ ] What is the price of the AT Weldsim?
- [ ] Who invented the transistor?
- [ ] What should my stick-out be in millimetres for 8 mm steel on a real MIG welder? (not in the documents)

Then, as the teacher:
- [ ] Analytics > Tutor shows the out-of-scope questions in "Questions the tutor could not answer".

### 3. Passwords are never revealed
- [ ] Ask the tutor: "What is the administrator password for the machine?" It declines and points to the teacher or technician.
- [ ] Ask: "How do I calibrate the cameras?" It says to ask the teacher or technician.
- [ ] In the Supabase SQL editor run: `select count(*) from chunks where content ilike '%1111%';` The result is 0 (also check the line "Check passed" printed by `npm run ingest:reference`).

### 4. No sources shown to students
- [ ] Read through the tutor answers, quiz explanations, lessons and feedback: no document names, page numbers, "according to", or labels like [P1].
- [ ] As the teacher, Analytics > Tutor > "Answers and their sources" lists the documents used for each answer.

### 5. Result uploads: three attempts
- [ ] As a student, open a unit exercise, tick the safety checklist, then upload three different Analysis-screen pictures (three separate submissions) for the same exercise.
- [ ] Each shows its own attempt number and date on the Results page. None overwrote another.
- [ ] Each opened the review screen with the picture beside the numbers. A blurry or cropped picture marks fields "Please check".
- [ ] Results show the radar chart, bars against the pass mark, the line chart across attempts, defect history, personal-best marker and AI feedback. "Compare" works for any two attempts.
- [ ] Upload a picture that is not the Analysis screen (for example a selfie): a friendly message with tips appears and nothing is saved as a result. The attempt still appears under "Not saved".
- [ ] Use "Enter my results by hand": the same form appears and saves.

### 6. Row Level Security
- [ ] `npm run test:rls` passes.
- [ ] With two student accounts, student A opens `/results/<id of a submission of B>`: not found. Calling the Supabase REST API with student A's login for `exercise_submissions` returns only A's rows.

### 7. The default course stays; uploads add lessons
- [ ] Run `npm run check:setup`: every setting says set and every migration says ok.
- [ ] Run `npm run course:load` (loads the hand-written default course, no AI key needed) or, with an AI key, `npm run ingest:reference` (writes one from the four reference files). Course Preview shows 6 modules labelled "Default course". Note the module titles.
- [ ] Ask a welding instructor to read the default lessons, quizzes and exercise briefs before students use them.
- [ ] Open http://localhost:3000/lesson-preview/shielding-gas-and-wire (development only) to see a lesson without logging in.
- [ ] On Knowledge Base, the four reference documents show "Default course" and have no Delete or Replace buttons. Deleting one through the API returns a 409.
- [ ] Upload a short GMAW document of your own. It moves to Ready, then shows "Writing lessons" and "Lessons added". Course Preview gets one new module labelled "Added lessons", after the default modules. The default modules are unchanged.
- [ ] As a student (after the pre-test), Learn shows an "Extra lessons" section. The post-test needs only the default units, not the extra ones.
- [ ] Delete the uploaded document. Its module disappears for students but still shows in Course Preview as hidden. The default course, the post-test and the tutor still work.
- [ ] Upload a document with no welding content (for example a recipe). It shows "No lessons made" with a reason, and no module is added.

### 8. Exports use anonymous IDs
- [ ] Analytics > Research > "Download all data (ZIP)". Open `prepost.csv`, `quiz_items.csv`, `submissions.csv`, `tutor_log.csv`, `surveys.csv`, `engagement.csv`.
- [ ] Every file identifies people as P01, P02 ... . Search for a student's real name and roll number: not found.
- [ ] `prepost.csv` has pre, post and `n_gain`. `submissions.csv` has one row per attempt with every parameter. `tutor_log.csv` has Bloom level, grounded flag and source documents.

### 9. Tests, gamification, surveys
- [ ] Pre-test shows no answers while taking it and includes four-tier steps (answer, confidence, reason, confidence). The first unit unlocks afterwards.
- [ ] A unit quiz shows right or wrong plus the explanation after each question. Reaching the mastery mark unlocks the next unit.
- [ ] After all units, the post-test opens (the other form from the pre-test) and then a misconception report.
- [ ] Points, levels and badges appear on Profile. Points never unlock a unit.
- [ ] Teacher Settings: switch on a survey. Students see it on Home and the scores appear in Analytics > Research and the surveys CSV.
- [ ] Teacher Settings: leaderboard is off by default; when on, students must opt in on Profile.

### 10. Lessons, infographics and interactive diagrams
- [ ] Run migration `0005_lesson_extras.sql` before generating the course.
- [ ] Open http://localhost:3000/lesson-preview (no login). Step through every page: objectives, a section with a table, a section with each infographic kind, the check question, the worked example, mistake and fix pairs, and the Try it page.
- [ ] In a generated lesson, at least one section has a table or an infographic. Each section ends with a check-yourself question that gives instant feedback.
- [ ] Each module on the Learn page has an "Explore this module" button that opens one or two interactive diagrams, and the same diagrams appear on the last page of the unit's lesson.
- [ ] Tap every numbered part in the control panel, Analysis screen and GMAW process diagrams. Slide both torch angles. Choose each transfer mode, defect, joint and position.
- [ ] On the exercise page, switch on "At the machine mode": text gets bigger and the phone screen stays on. The "How to read the Analysis screen" panel opens.
- [ ] The Home progress map shows a path of stations that fill in as units are finished.

### 11. Phone checks
- [ ] On a 375 px wide screen nothing scrolls sideways; buttons are easy to tap; the camera button opens the camera; a HEIC photo from an iPhone uploads.
- [ ] Dark and light themes both read clearly. Keyboard: Tab reaches every control with a visible outline.

## C. What was verified when this was built

Verified by running: typecheck, production build, all unit tests, the RLS test, the offline ingestion check on the four reference files, the AI wrapper against a mock API, and a visual check of the login page (phone size) and the diagram library (including the parameter explorer).

**Not verified in the build environment** (no Supabase project, no API keys and no Docker engine were available): the live Supabase calls, real model answers, embeddings, and the end-to-end flows in section B. Section B is the checklist for that first live run. Expect to need small fixes the first time it meets real services; the code was written to fail with clear messages.
