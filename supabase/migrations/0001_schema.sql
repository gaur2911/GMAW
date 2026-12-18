-- =====================================================================
-- 0001_schema.sql : tables and indexes
-- GMAW Learning App. Run migrations in order (0001, 0002, 0003).
--
-- Reading guide (for non-programmers):
--   * "profiles" / "students"    : who can log in, and their anonymous research ID
--   * "documents" / "chunks"     : the teacher's knowledge base and its searchable pieces
--   * "jobs"                     : background work queue (ingestion, course generation)
--   * "course_versions" .. "exercises" : the AI-generated course
--   * "quiz_*", "student_progress"     : quizzes, tests and learning progress
--   * "exercise_submissions" ..  : result screenshots and what was read from them
--   * "tutor_*"                  : chat with the AI tutor (sources are kept apart, teacher only)
--   * "points_events", "badges"  : gamification
--   * "survey_responses", "consent_records", "events" : research data
-- =====================================================================

create extension if not exists vector;
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
-- Settings (one row per setting; values are JSON)
-- ---------------------------------------------------------------------
create table app_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------
create type user_role as enum ('teacher', 'student');

create table profiles (
  id                    uuid primary key references auth.users(id) on delete cascade,
  role                  user_role not null,
  display_name          text,
  username              text unique,                 -- roll number for students, email for teachers
  must_change_password  boolean not null default false,
  active                boolean not null default true,
  created_at            timestamptz not null default now()
);

create sequence research_id_seq start 1;

create table students (
  id             uuid primary key references profiles(id) on delete cascade,
  roll_number    text not null unique,
  full_name      text not null,
  batch          text,
  research_id    text not null unique default ('P' || lpad(nextval('research_id_seq')::text, 2, '0')),
  -- Test form used for the pre-test ('A' or 'B'). The post-test uses the other one.
  pretest_form   text not null default 'A' check (pretest_form in ('A', 'B')),
  profile_data   jsonb not null default '{}'::jsonb,  -- year, prior welding / AR-VR experience, gaming hours
  consented_at   timestamptz,
  created_at     timestamptz not null default now()
);

-- Remembers deletions so research IDs are never reused by mistake.
create table deletion_log (
  research_id  text primary key,
  deleted_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Knowledge base
-- ---------------------------------------------------------------------
create table documents (
  id                 uuid primary key default gen_random_uuid(),
  title              text not null,
  original_filename  text not null,
  file_path          text not null,                  -- path inside the "kb-documents" storage bucket
  mime_type          text,
  size_bytes         bigint,
  status             text not null default 'queued'
                     check (status in ('queued', 'extracting', 'chunking', 'embedding', 'ready', 'failed')),
  status_detail      text,
  tags               text[] not null default '{}',
  scope_notes        text,
  visibility         text not null default 'students' check (visibility in ('students', 'hidden')),
  redact_credentials boolean not null default true,
  redaction_count    int not null default 0,
  page_count         int,
  chunk_count        int not null default 0,
  uploaded_by        uuid references profiles(id),
  uploaded_at        timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create table chunks (
  id             uuid primary key default gen_random_uuid(),
  document_id    uuid not null references documents(id) on delete cascade,
  chunk_index    int not null,
  content        text not null,
  section_title  text,
  page           int,
  token_estimate int not null default 0,
  -- Chunks about administrator-only machine procedures are kept out of student answers.
  admin_only     boolean not null default false,
  embedding      vector(1024),
  tsv            tsvector generated always as
                   (to_tsvector('english', coalesce(section_title, '') || ' ' || content)) stored,
  created_at     timestamptz not null default now(),
  unique (document_id, chunk_index)
);
create index chunks_document_idx on chunks(document_id);
create index chunks_tsv_idx on chunks using gin (tsv);
create index chunks_embedding_idx on chunks using hnsw (embedding vector_cosine_ops);

-- ---------------------------------------------------------------------
-- Background jobs
-- ---------------------------------------------------------------------
create table jobs (
  id           uuid primary key default gen_random_uuid(),
  type         text not null check (type in ('ingest_document', 'generate_course')),
  payload      jsonb not null default '{}'::jsonb,
  state        jsonb not null default '{}'::jsonb,   -- resumable progress (which steps are done)
  status       text not null default 'queued' check (status in ('queued', 'running', 'done', 'failed')),
  progress     int not null default 0 check (progress between 0 and 100),
  message      text,
  error        text,
  attempts     int not null default 0,
  document_id  uuid references documents(id) on delete cascade,
  run_after    timestamptz not null default now(),
  locked_at    timestamptz,
  created_at   timestamptz not null default now(),
  started_at   timestamptz,
  finished_at  timestamptz
);
create index jobs_queue_idx on jobs(status, run_after);

-- ---------------------------------------------------------------------
-- AI-generated course (read-only for everyone except the generator)
-- ---------------------------------------------------------------------
create table course_versions (
  id           uuid primary key default gen_random_uuid(),
  version      int not null unique,
  status       text not null default 'generating'
               check (status in ('generating', 'ready', 'failed', 'superseded')),
  is_active    boolean not null default false,       -- the version students see
  job_id       uuid references jobs(id) on delete set null,
  kb_snapshot  jsonb not null default '{}'::jsonb,   -- document ids and chunk counts used
  model        text,
  notes        text,
  created_at   timestamptz not null default now(),
  finished_at  timestamptz
);
create unique index course_versions_one_active on course_versions(is_active) where is_active;

create table modules (
  id                 uuid primary key default gen_random_uuid(),
  course_version_id  uuid not null references course_versions(id) on delete cascade,
  slug               text not null,
  position           int not null,
  title              text not null,
  summary            text,
  objectives         jsonb not null default '[]'::jsonb,
  unique (course_version_id, slug)
);

create table units (
  id                 uuid primary key default gen_random_uuid(),
  module_id          uuid not null references modules(id) on delete cascade,
  course_version_id  uuid not null references course_versions(id) on delete cascade,
  slug               text not null,                  -- stable across versions, used to carry progress over
  position           int not null,
  title              text not null,
  summary            text,
  objectives         jsonb not null default '[]'::jsonb,
  kb_queries         jsonb not null default '[]'::jsonb,
  unique (course_version_id, slug)
);

create table theory_items (
  id            uuid primary key default gen_random_uuid(),
  unit_id       uuid not null references units(id) on delete cascade,
  position      int not null,
  kind          text not null check (kind in ('section', 'worked_example', 'common_mistakes')),
  heading       text not null,
  body_md       text not null,
  diagram_ids   text[] not null default '{}',
  grounded      boolean not null default true,
  check_note    text
);

create table quizzes (
  id         uuid primary key default gen_random_uuid(),
  unit_id    uuid not null references units(id) on delete cascade,
  title      text not null
);

-- One table holds unit quiz items, four-tier misconception items and the pre/post test bank.
create table quiz_questions (
  id                 uuid primary key default gen_random_uuid(),
  course_version_id  uuid not null references course_versions(id) on delete cascade,
  quiz_id            uuid references quizzes(id) on delete cascade,
  unit_id            uuid references units(id) on delete cascade,
  pool               text not null check (pool in ('unit', 'testbank', 'misconception')),
  form               text check (form in ('A', 'B')),     -- parallel test forms
  pair_key           text,                                -- links the A and B version of the same idea
  position           int not null default 0,
  type               text not null check (type in ('single', 'multiple')),
  stem               text not null,
  options            jsonb not null,                       -- [{id, text}]
  correct_ids        text[] not null,
  explanation        text not null,
  topic_tag          text,
  misconception_tag  text,
  difficulty         text check (difficulty in ('easy', 'medium', 'hard')),
  bloom_level        text check (bloom_level in ('remember', 'understand', 'apply', 'analyse', 'evaluate', 'create')),
  -- Four-tier fields (tier 1 = answer, 2 = confidence, 3 = reason, 4 = confidence in reason)
  is_four_tier       boolean not null default false,
  reason_options     jsonb,                                -- [{id, text}]
  correct_reason_id  text,
  misconception_note text,
  grounded           boolean not null default true,
  check_note         text
);
create index quiz_questions_unit_idx on quiz_questions(unit_id);
create index quiz_questions_pool_idx on quiz_questions(course_version_id, pool, form);

create table exercises (
  id                 uuid primary key default gen_random_uuid(),
  unit_id            uuid not null references units(id) on delete cascade,
  title              text not null,
  objective          text not null,
  setup              jsonb not null default '{}'::jsonb,   -- joint, position, material, thickness, filler, gas, level, passes
  targets            jsonb not null default '[]'::jsonb,   -- [{parameter, target_text}]
  machine_steps      jsonb not null default '[]'::jsonb,
  analysis_checklist jsonb not null default '[]'::jsonb,   -- what to look at on the Analysis screen
  grounded           boolean not null default true,
  check_note         text
);
create unique index exercises_unit_idx on exercises(unit_id);

-- ---------------------------------------------------------------------
-- Student progress, quizzes and tests
-- ---------------------------------------------------------------------
create table student_progress (
  student_id        uuid not null references students(id) on delete cascade,
  unit_id           uuid not null references units(id) on delete cascade,
  unit_slug         text not null,
  theory_done       boolean not null default false,
  theory_seconds    int not null default 0,
  best_quiz_score   numeric(5,2),
  quiz_mastered     boolean not null default false,
  checklist_done    boolean not null default false,
  exercise_done     boolean not null default false,       -- at least one confirmed submission
  status            text not null default 'in_progress' check (status in ('in_progress', 'done')),
  started_at        timestamptz not null default now(),
  completed_at      timestamptz,
  updated_at        timestamptz not null default now(),
  primary key (student_id, unit_id)
);

create table quiz_attempts (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references students(id) on delete cascade,
  kind           text not null check (kind in ('unit', 'practice', 'weakness', 'pre', 'post', 'retention')),
  unit_id        uuid references units(id) on delete set null,
  form           text check (form in ('A', 'B')),
  status         text not null default 'in_progress' check (status in ('in_progress', 'finished')),
  question_ids   uuid[] not null default '{}',             -- shuffled order shown to the student
  score_percent  numeric(5,2),
  correct_count  int,
  total_count    int,
  meta           jsonb not null default '{}'::jsonb,
  started_at     timestamptz not null default now(),
  finished_at    timestamptz
);
create index quiz_attempts_student_idx on quiz_attempts(student_id, started_at);

create table quiz_attempt_items (
  id                  uuid primary key default gen_random_uuid(),
  attempt_id          uuid not null references quiz_attempts(id) on delete cascade,
  student_id          uuid not null references students(id) on delete cascade,
  question_id         uuid not null references quiz_questions(id) on delete cascade,
  selected_ids        text[] not null default '{}',
  correct             boolean not null,
  confidence          int,                                  -- tier 2 (1 to 5)
  reason_id           text,                                 -- tier 3
  reason_correct      boolean,
  reason_confidence   int,                                  -- tier 4 (1 to 5)
  tier_class          text,                                 -- scientific_knowledge | misconception | lack_of_knowledge | lucky_guess | other
  time_ms             int,
  answered_at         timestamptz not null default now(),
  unique (attempt_id, question_id)
);
create index quiz_attempt_items_student_idx on quiz_attempt_items(student_id);

-- ---------------------------------------------------------------------
-- Result screenshots, submissions and what was read from them
-- ---------------------------------------------------------------------
create table exercise_submissions (
  id              uuid primary key default gen_random_uuid(),
  student_id      uuid not null references students(id) on delete cascade,
  exercise_id     uuid not null references exercises(id) on delete cascade,
  unit_id         uuid not null references units(id) on delete cascade,
  attempt_number  int not null,                             -- per student and exercise, never reused
  status          text not null default 'processing'
                  check (status in ('processing', 'needs_review', 'confirmed', 'rejected', 'manual')),
  reject_reason   text,
  feedback        jsonb,                                    -- AI feedback shown to the student
  feedback_at     timestamptz,
  created_at      timestamptz not null default now(),
  unique (student_id, exercise_id, attempt_number)
);
create index exercise_submissions_student_idx on exercise_submissions(student_id, created_at);

create table submission_images (
  id             uuid primary key default gen_random_uuid(),
  submission_id  uuid not null references exercise_submissions(id) on delete cascade,
  student_id     uuid not null references students(id) on delete cascade,
  storage_path   text not null,
  position       int not null default 0,
  size_bytes     int,
  created_at     timestamptz not null default now()
);

create table extracted_results (
  id                 uuid primary key default gen_random_uuid(),
  submission_id      uuid not null unique references exercise_submissions(id) on delete cascade,
  student_id         uuid not null references students(id) on delete cascade,
  raw_extraction     jsonb,                                 -- exactly what the model read (never edited)
  final_values       jsonb,                                 -- final values (student corrected)
  confidence         jsonb,                                 -- per-field confidence 0..1
  corrected_fields   text[] not null default '{}',
  source             text not null default 'vision' check (source in ('vision', 'manual')),
  student_confirmed  boolean not null default false,
  confirmed_at       timestamptz,
  model              text,
  created_at         timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Tutor chat. Sources and audit data live in tutor_message_meta (teacher only).
-- ---------------------------------------------------------------------
create table tutor_conversations (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references students(id) on delete cascade,
  unit_id     uuid references units(id) on delete set null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table tutor_messages (
  id               uuid primary key default gen_random_uuid(),
  conversation_id  uuid not null references tutor_conversations(id) on delete cascade,
  student_id       uuid not null references students(id) on delete cascade,
  role             text not null check (role in ('student', 'tutor')),
  text             text not null,
  diagram_ids      text[] not null default '{}',
  created_at       timestamptz not null default now()
);
create index tutor_messages_conv_idx on tutor_messages(conversation_id, created_at);

create table tutor_message_meta (
  message_id           uuid primary key references tutor_messages(id) on delete cascade,
  student_id           uuid not null references students(id) on delete cascade,
  retrieved_chunk_ids  uuid[] not null default '{}',
  grounded_flag        boolean,
  bloom_level          text,
  category             text,
  mode                 text,                                -- hint | explanation | direct | refusal | canned
  flagged_unanswered   boolean not null default false,
  response_ms          int,
  followed_up          boolean not null default false,
  model                text
);

create table unanswered_questions (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references students(id) on delete cascade,
  message_id   uuid references tutor_messages(id) on delete set null,
  question     text not null,
  reason       text,
  resolved     boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Gamification
-- ---------------------------------------------------------------------
create table points_events (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references students(id) on delete cascade,
  kind         text not null,
  points       int not null,
  ref_id       text,
  dedupe_key   text,                                        -- makes one-time awards idempotent
  created_at   timestamptz not null default now(),
  unique (student_id, dedupe_key)
);

create table badges (                                        -- awarded badges (definitions live in code)
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references students(id) on delete cascade,
  badge_key    text not null,
  awarded_at   timestamptz not null default now(),
  unique (student_id, badge_key)
);

create table checklist_completions (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references students(id) on delete cascade,
  exercise_id   uuid not null references exercises(id) on delete cascade,
  created_at    timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Research: surveys, consent, events, LLM usage, rate limits
-- ---------------------------------------------------------------------
create table surveys (
  key          text primary key,
  title        text not null,
  description  text,
  items        jsonb not null,
  updated_at   timestamptz not null default now()
);

create table survey_responses (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references students(id) on delete cascade,
  survey_key    text not null,
  responses     jsonb not null,                              -- item level answers
  scores        jsonb not null,                              -- computed scores
  completed_at  timestamptz not null default now(),
  unique (student_id, survey_key)
);

create table consent_records (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references students(id) on delete cascade,
  consent_text_version text not null,
  agreed        boolean not null,
  created_at    timestamptz not null default now()
);

create table events (
  id          bigserial primary key,
  student_id  uuid references students(id) on delete cascade,
  type        text not null,
  data        jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index events_student_idx on events(student_id, created_at);
create index events_type_idx on events(type, created_at);

create table llm_usage (
  id             bigserial primary key,
  student_id     uuid references students(id) on delete cascade,
  purpose        text not null,
  model          text,
  input_tokens   int not null default 0,
  output_tokens  int not null default 0,
  created_at     timestamptz not null default now()
);
create index llm_usage_student_idx on llm_usage(student_id, created_at);

create table rate_limit_hits (
  id          bigserial primary key,
  student_id  uuid not null references students(id) on delete cascade,
  bucket      text not null,
  created_at  timestamptz not null default now()
);
create index rate_limit_hits_idx on rate_limit_hits(student_id, bucket, created_at);

-- ---------------------------------------------------------------------
-- Default settings
-- ---------------------------------------------------------------------
insert into app_settings (key, value) values
  ('mastery_threshold',        '70'::jsonb),
  ('exercise_passing_score',   '90'::jsonb),
  ('leaderboard_enabled',      'false'::jsonb),
  ('retention_quiz_days',      '14'::jsonb),
  ('daily_token_budget',       '200000'::jsonb),
  ('tutor_rate_limit_per_min', '8'::jsonb),
  ('upload_rate_limit_per_hour', '30'::jsonb),
  ('extraction_confidence_threshold', '0.75'::jsonb),
  ('class_overlay_enabled',    'true'::jsonb),
  ('survey_schedule',          '{"sus": {"enabled": false}, "nasa_tlx": {"enabled": false}, "imi": {"enabled": false}, "needs": {"enabled": false}}'::jsonb);
