# Teacher guide

You do not write any lessons. You upload documents; the app writes the course from them, gives students an AI tutor, and shows you how the class is doing. This guide covers everything you do, in about three pages.

## 1. First time

1. Open the app and sign in with the teacher e-mail and password set up for you (`/login`).
2. Go to **Settings** and check the rules (all have sensible defaults):
   * **Mastery mark** for unit quizzes (default 70 percent). A unit opens when the student reaches this mark on the quiz of the unit before it.
   * **Passing score** for machine exercises (default 90 out of 100).
   * **Days until the retention quiz opens** after a student finishes the post-test.
   * **Class board** (off by default) and the anonymous **class average** on result charts.
   * **Surveys:** switch on SUS, NASA-TLX, IMI or need satisfaction when you want students to answer them, and set a start date.
3. Press **Save**.

## 2. Knowledge Base: upload your documents

1. Open **Knowledge Base**. Drag in PDF, Word, PowerPoint, TXT or Markdown files (up to 100 MB each, several at once). Upload them once: they work for every student on every phone.
2. Each document moves through **Queued, Reading, Splitting, Indexing, Ready**. If one shows **Failed**, read the message under it and press **Retry**.
3. Use **Settings** on a document to:
   * rename it and add tags (for example "machine", "GMAW theory", "safety"),
   * write scope notes for yourself,
   * choose **Use for students** or keep it hidden from the course and tutor,
   * keep **Remove credentials** on. It finds passwords, PINs and keys and removes them before anything is stored. (The troubleshooting sheet contains the machine's administrator password; with this switched on, it never reaches students or the AI.)
4. **Replace file** swaps in a new version. **Delete** removes it. The search index updates by itself. The documents marked **Default course** are the permanent base of the course: they cannot be deleted, hidden or replaced.
5. The app comes with a **default GMAW course** of 6 modules and 12 units. It is loaded once by whoever set up the app (`npm run course:load`). The page shows **Course** status. The **default GMAW course** is built once from the core documents and never changes. Each document you upload afterwards adds its own **lessons** after the default course (a pill on the document shows "Writing lessons", then "Lessons added"). This takes several minutes. Keep the page open, or ask whoever set up the app to run the background worker.

Good to know: the course only teaches GMAW and only what your documents support. If a document has no exact numbers for something, the exercise says "as shown on your machine's screen". You cannot edit generated lessons; add a document to add lessons. If a document has no welding material, the app says so and adds nothing. Deleting or hiding an uploaded document hides its lessons from students (their progress is kept). **Check for new lessons** only retries documents whose lessons failed; it never rebuilds the default course.

## 3. Course Preview

**Course Preview** shows the generated course read-only. Modules are labelled **Default course** or **Added lessons**: lessons, quiz questions with their answers, exercise briefs, the pre/post test bank (forms A and B) and the misconception items. Older versions are kept. Items that failed the fact check are never shown to students.

## 4. Students

1. Open **Students**. **Add student** (name, roll number, optional batch), or **Import from CSV** (one student per line: name, roll number, batch).
2. A table of first passwords appears **once**. Press **Download credentials sheet** and give each student theirs. The username is the roll number. Students choose their own password at first sign-in, then read the study information and give consent.
3. Each student also gets an anonymous research ID (P01, P02 ...) used in all exports.
4. Per student you can **reset the password**, **deactivate**, **view activity**, or **delete data** (for a withdrawal request: it removes everything).

## 5. Analytics

Open **Analytics** (read-only). It has four tabs:

* **Class overview:** students, activity in the last 7 days, average quiz score, completion by unit, and a table with each student's progress.
* **Learning:** the weak-topic heatmap (topics by student), the most missed quiz questions, the most common defects, and which technique parameters are weakest. It also shows how often students corrected the numbers read from their pictures.
* **Tutor:** question volume, the Bloom level of each student's questions, the share of answers flagged "not grounded", and **questions the tutor could not answer**. Add a document that covers a gap and press **Mark handled**. The list of answers shows the **source documents** used. Only you see sources; students never do.
* **Research:** pre-test and post-test results, **N-gain** per student and for the class, survey results, and all exports.

Click a student's name for their page: progress, quiz and test history, every submission with its pictures and extracted values, charts across attempts, badges, and their tutor use.

## 6. Exports

On **Analytics** use **Download all data (ZIP)** for every CSV plus a PDF summary, or the single files on the **Research** tab. Files list people only as P01, P02 ... (never names or roll numbers) and include: pre/post and N-gain, every quiz answer (with confidence and time), every submission with all parameters, the tutor log (with Bloom level, grounded flag and sources), surveys and engagement.

## 7. Running the pilot: a suggested order

1. Upload documents; wait for **Ready** and a ready course; skim **Course Preview**.
2. Add students; hand out credentials.
3. Students sign in, consent, and take the **pre-test**.
4. Students work through units: lesson, quiz, machine exercise, upload the Analysis screen, read the feedback, try again.
5. Switch on surveys when you want them.
6. After the last unit, students take the **post-test**; the **retention quiz** opens later.
7. Export and analyse.

## 8. If something looks wrong

* A document stays **Queued**: the background worker is not running; keep the Knowledge Base page open or ask for it to be started.
* The tutor keeps saying it does not have something: check **Analytics > Tutor > unanswered questions** and add a document that covers it.
* A student cannot sign in: **Reset password** gives a new first password.
* A student says a unit is locked: they need the mastery mark on the quiz before it, and the pre-test first.
