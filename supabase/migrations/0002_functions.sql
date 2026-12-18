-- =====================================================================
-- 0002_functions.sql : helper functions used by policies and the app
-- =====================================================================

-- Is the current logged-in user a teacher?
-- SECURITY DEFINER so policies can call it without recursion on "profiles".
create or replace function is_teacher() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'teacher' and active);
$$;

-- Does the given student row belong to the current user?
create or replace function is_self(student uuid) returns boolean
language sql stable as $$
  select student = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- Hybrid retrieval: vector search + keyword search, merged with
-- Reciprocal Rank Fusion (RRF). Returns the best `match_count` chunks.
--   query_text      : the plain-language query (keywords are OR-ed together)
--   query_embedding : may be NULL, then only keyword search is used
-- Admin-only chunks and hidden documents are never returned.
-- ---------------------------------------------------------------------
create or replace function hybrid_search(
  query_text      text,
  query_embedding vector(1024),
  match_count     int default 8,
  rrf_k           int default 60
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

-- ---------------------------------------------------------------------
-- Job queue: claim one job safely (several workers can run at once).
-- Jobs stuck in "running" for more than 8 minutes are picked up again.
-- ---------------------------------------------------------------------
create or replace function claim_job() returns jobs
language plpgsql security definer set search_path = public as $$
declare
  j jobs;
begin
  select * into j from jobs
  where (status = 'queued' and run_after <= now())
     or (status = 'running' and locked_at < now() - interval '8 minutes')
  order by created_at
  limit 1
  for update skip locked;

  if not found then
    return null;
  end if;

  update jobs
     set status = 'running', locked_at = now(), started_at = coalesce(started_at, now()), attempts = attempts + 1
   where id = j.id
   returning * into j;
  return j;
end;
$$;

revoke all on function claim_job() from public;

-- Pre/post-test helper: next version number for a course.
create or replace function next_course_version() returns int
language sql stable as $$
  select coalesce(max(version), 0) + 1 from course_versions;
$$;
