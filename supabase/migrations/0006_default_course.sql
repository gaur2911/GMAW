-- =====================================================================
-- 0006_default_course.sql : a permanent default course plus add-on lessons
--
-- The DEFAULT course is built once from the "core" documents (the machine manual, the SOP, the
-- troubleshooting sheet and the Lincoln handbook) and is never regenerated or removed by a teacher
-- upload. When the teacher uploads more documents, each one gets its own ADD-ON module that is
-- appended to the same course. Removing an uploaded document hides its add-on module (student data
-- on it is kept); it never touches the default course, the pre/post test or the research data.
-- =====================================================================

-- A core document belongs to the default course: it cannot be deleted or hidden from the app.
alter table documents add column if not exists is_core boolean not null default false;

-- Progress of the add-on lessons for an uploaded document.
--   null        : not started
--   generating  : being written now
--   ready       : its module is live
--   skipped     : the document has no GMAW material to teach (see addon_note)
--   failed      : generation failed (see addon_note); the teacher can run it again
alter table documents add column if not exists addon_status text
  check (addon_status in ('generating', 'ready', 'skipped', 'failed'));
alter table documents add column if not exists addon_note text;

-- Where a module came from and whether students can see it yet.
alter table modules add column if not exists origin text not null default 'base'
  check (origin in ('base', 'addon'));
alter table modules add column if not exists status text not null default 'live'
  check (status in ('building', 'live', 'archived'));
alter table modules add column if not exists source_document_id uuid references documents(id) on delete set null;
create index if not exists modules_source_document_idx on modules(source_document_id);

-- Students read only live modules (and the units in them), straight from the database as well.
drop policy if exists modules_read on modules;
create policy modules_read on modules for select to authenticated
  using (is_teacher() or (status = 'live' and exists (
    select 1 from course_versions v where v.id = course_version_id and v.is_active)));

drop policy if exists units_read on units;
create policy units_read on units for select to authenticated
  using (is_teacher() or exists (
    select 1 from modules m join course_versions v on v.id = m.course_version_id
    where m.id = module_id and m.status = 'live' and v.is_active));

drop policy if exists theory_items_read on theory_items;
create policy theory_items_read on theory_items for select to authenticated
  using (is_teacher() or exists (
    select 1 from units u join modules m on m.id = u.module_id join course_versions v on v.id = u.course_version_id
    where u.id = unit_id and m.status = 'live' and v.is_active));

drop policy if exists exercises_read on exercises;
create policy exercises_read on exercises for select to authenticated
  using (is_teacher() or exists (
    select 1 from units u join modules m on m.id = u.module_id join course_versions v on v.id = u.course_version_id
    where u.id = unit_id and m.status = 'live' and v.is_active));

-- Search can be limited to chosen documents, so an add-on lesson is written only from its own document.
drop function if exists hybrid_search(text, vector, int, int);
create or replace function hybrid_search(
  query_text      text,
  query_embedding vector(1024),
  match_count     int default 8,
  rrf_k           int default 60,
  doc_ids         uuid[] default null
)
returns table (
  chunk_id      uuid,
  document_id   uuid,
  content       text,
  section_title text,
  page          int,
  score         double precision
)
language plpgsql stable set search_path = public, extensions as $$
declare
  tsq tsquery;
  words text;
begin
  select string_agg(quote_literal(w), ' | ') into words
  from (
    select distinct w
    from regexp_split_to_table(lower(regexp_replace(coalesce(query_text, ''), '[^a-zA-Z0-9 ]', ' ', 'g')), '\s+') as w
    where length(w) > 2
    limit 40
  ) s;

  if words is not null then
    tsq := to_tsquery('english', words);
  end if;

  return query
  with eligible as (
    select c.id, c.document_id, c.content, c.section_title, c.page, c.embedding, c.tsv
    from chunks c
    join documents d on d.id = c.document_id
    where d.status = 'ready' and d.visibility = 'students' and not c.admin_only
      and (doc_ids is null or c.document_id = any (doc_ids))
  ),
  vec as (
    select e.id, row_number() over (order by e.embedding <=> query_embedding) as rnk
    from eligible e
    where query_embedding is not null and e.embedding is not null
    order by e.embedding <=> query_embedding
    limit match_count * 4
  ),
  kw as (
    select e.id, row_number() over (order by ts_rank_cd(e.tsv, tsq) desc) as rnk
    from eligible e
    where tsq is not null and e.tsv @@ tsq
    order by ts_rank_cd(e.tsv, tsq) desc
    limit match_count * 4
  ),
  merged as (
    select coalesce(vec.id, kw.id) as id,
           coalesce(1.0 / (rrf_k + vec.rnk), 0) + coalesce(1.0 / (rrf_k + kw.rnk), 0) as score
    from vec full outer join kw on vec.id = kw.id
  )
  select e.id, e.document_id, e.content, e.section_title, e.page, m.score::double precision
  from merged m join eligible e on e.id = m.id
  order by m.score desc
  limit match_count;
end;
$$;

-- The new function must stay server-only, like the others (see 0004).
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.is_self(uuid) to authenticated;
grant execute on all functions in schema public to service_role;
