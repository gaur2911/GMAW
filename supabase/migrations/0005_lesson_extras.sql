-- =====================================================================
-- 0005_lesson_extras.sql : richer lessons and interactive diagrams per module
--
--   theory_items.data        : the structured extras of a lesson section, as JSON:
--                                key idea, infographic, check-yourself question,
--                                worked-example steps, "mistake and fix" pairs
--   modules.interactive_ids  : which interactive diagrams belong to the module
-- =====================================================================

alter table theory_items add column if not exists data jsonb not null default '{}'::jsonb;
alter table modules add column if not exists interactive_ids text[] not null default '{}';
