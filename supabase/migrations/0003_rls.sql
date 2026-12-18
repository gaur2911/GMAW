-- =====================================================================
-- 0003_rls.sql : Row Level Security
--
-- Principles
--   * Every table has RLS switched on.
--   * Teacher: can read everything (the "is_teacher()" check).
--   * Student: can read only their own rows. Anything that decides a score
--     (quiz marking, extraction results, points) is WRITTEN BY THE SERVER
--     with the service-role key, so a student cannot forge it by calling the
--     database directly. The service role bypasses RLS by design.
--   * Students can never read: documents, chunks, jobs, quiz answers,
--     tutor sources, other students' data.
-- =====================================================================

alter table app_settings          enable row level security;
alter table profiles              enable row level security;
alter table students              enable row level security;
alter table deletion_log          enable row level security;
alter table documents             enable row level security;
alter table chunks                enable row level security;
alter table jobs                  enable row level security;
alter table course_versions       enable row level security;
alter table modules               enable row level security;
alter table units                 enable row level security;
alter table theory_items          enable row level security;
alter table quizzes               enable row level security;
alter table quiz_questions        enable row level security;
alter table exercises             enable row level security;
alter table student_progress      enable row level security;
alter table quiz_attempts         enable row level security;
alter table quiz_attempt_items    enable row level security;
alter table exercise_submissions  enable row level security;
alter table submission_images     enable row level security;
alter table extracted_results     enable row level security;
alter table tutor_conversations   enable row level security;
alter table tutor_messages        enable row level security;
alter table tutor_message_meta    enable row level security;
alter table unanswered_questions  enable row level security;
alter table points_events         enable row level security;
alter table badges                enable row level security;
alter table checklist_completions enable row level security;
alter table surveys               enable row level security;
alter table survey_responses      enable row level security;
alter table consent_records       enable row level security;
alter table events                enable row level security;
alter table llm_usage             enable row level security;
alter table rate_limit_hits       enable row level security;

-- ---------------- settings ----------------
create policy settings_read  on app_settings for select to authenticated using (true);
create policy settings_write on app_settings for all    to authenticated using (is_teacher()) with check (is_teacher());

-- ---------------- people ----------------
create policy profiles_read  on profiles for select to authenticated using (id = auth.uid() or is_teacher());
create policy profiles_write on profiles for all    to authenticated using (is_teacher()) with check (is_teacher());

create policy students_read  on students for select to authenticated using (id = auth.uid() or is_teacher());
create policy students_write on students for all    to authenticated using (is_teacher()) with check (is_teacher());

create policy deletion_log_teacher on deletion_log for select to authenticated using (is_teacher());

-- ---------------- knowledge base: teacher only ----------------
create policy documents_teacher on documents for all to authenticated using (is_teacher()) with check (is_teacher());
create policy chunks_teacher    on chunks    for all to authenticated using (is_teacher()) with check (is_teacher());
create policy jobs_teacher      on jobs      for all to authenticated using (is_teacher()) with check (is_teacher());

-- ---------------- generated course ----------------
-- Students may read the course content of the ACTIVE version only.
create policy course_versions_read on course_versions for select to authenticated
  using (is_teacher() or is_active);

create policy modules_read on modules for select to authenticated
  using (is_teacher() or exists (select 1 from course_versions v where v.id = course_version_id and v.is_active));

create policy units_read on units for select to authenticated
  using (is_teacher() or exists (select 1 from course_versions v where v.id = course_version_id and v.is_active));

create policy theory_items_read on theory_items for select to authenticated
  using (is_teacher() or exists (
    select 1 from units u join course_versions v on v.id = u.course_version_id
    where u.id = unit_id and v.is_active));

create policy exercises_read on exercises for select to authenticated
  using (is_teacher() or exists (
    select 1 from units u join course_versions v on v.id = u.course_version_id
    where u.id = unit_id and v.is_active));

-- Quiz content holds the answer keys, so students read it only through the server.
create policy quizzes_teacher        on quizzes        for select to authenticated using (is_teacher());
create policy quiz_questions_teacher on quiz_questions for select to authenticated using (is_teacher());

-- ---------------- student-owned data ----------------
create policy progress_read on student_progress for select to authenticated using (student_id = auth.uid() or is_teacher());
-- (Progress is written by the server only, so mastery cannot be forged from the browser.)

create policy attempts_read on quiz_attempts      for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy items_read    on quiz_attempt_items for select to authenticated using (student_id = auth.uid() or is_teacher());

create policy submissions_read on exercise_submissions for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy images_read      on submission_images    for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy results_read     on extracted_results    for select to authenticated using (student_id = auth.uid() or is_teacher());

create policy conversations_read  on tutor_conversations for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy conversations_write on tutor_conversations for insert to authenticated with check (student_id = auth.uid());
create policy messages_read       on tutor_messages for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy messages_write      on tutor_messages for insert to authenticated
  with check (student_id = auth.uid() and role = 'student');

-- Sources, grounding flags and unanswered questions: teacher only.
create policy message_meta_teacher on tutor_message_meta   for select to authenticated using (is_teacher());
create policy unanswered_teacher   on unanswered_questions for all    to authenticated using (is_teacher()) with check (is_teacher());

create policy points_read   on points_events for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy badges_read   on badges        for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy checklist_read on checklist_completions for select to authenticated using (student_id = auth.uid() or is_teacher());

create policy surveys_read on surveys for select to authenticated using (true);
create policy survey_responses_read on survey_responses for select to authenticated using (student_id = auth.uid() or is_teacher());
create policy consent_read on consent_records for select to authenticated using (student_id = auth.uid() or is_teacher());

create policy events_teacher on events for select to authenticated using (is_teacher());
create policy llm_usage_teacher on llm_usage for select to authenticated using (is_teacher());
-- rate_limit_hits: no policy, so only the service role can touch it.

-- ---------------------------------------------------------------------
-- Storage buckets (Supabase). Both are private.
--   kb-documents : teacher uploads
--   submissions  : result screenshots, stored under <student-uuid>/...
-- ---------------------------------------------------------------------
do $$
begin
  if exists (select 1 from information_schema.schemata where schema_name = 'storage') then
    insert into storage.buckets (id, name, public)
    values ('kb-documents', 'kb-documents', false), ('submissions', 'submissions', false)
    on conflict (id) do nothing;

    execute 'create policy kb_documents_teacher on storage.objects for all to authenticated
             using (bucket_id = ''kb-documents'' and public.is_teacher())
             with check (bucket_id = ''kb-documents'' and public.is_teacher())';

    execute 'create policy submissions_own_read on storage.objects for select to authenticated
             using (bucket_id = ''submissions'' and (public.is_teacher()
                    or (storage.foldername(name))[1] = auth.uid()::text))';
  end if;
end $$;
