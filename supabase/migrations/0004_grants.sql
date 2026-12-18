-- =====================================================================
-- 0004_grants.sql : who may touch the tables at all
--
-- Row Level Security (0003) decides WHICH ROWS a person may see. Before that, Postgres checks that the
-- role is allowed to use the table at all ("privileges"). Newer Supabase projects do not hand out these
-- privileges automatically for tables created in the SQL editor, so they are granted here.
--
--   service_role  : the server (full access; used only in server code)
--   authenticated : a signed-in teacher or student (limited by the RLS policies in 0003)
--   anon          : a visitor who is not signed in: no access to anything
-- =====================================================================

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- The RLS policies call these two helpers, so signed-in users must be allowed to run them.
-- (claim_job, hybrid_search and the rest stay server-only.)
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_teacher() to authenticated;
grant execute on function public.is_self(uuid) to authenticated;
grant execute on all functions in schema public to service_role;

-- Tables and functions added later get the same privileges.
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;
