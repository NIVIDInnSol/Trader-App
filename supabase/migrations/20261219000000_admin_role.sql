-- The Fixfare team's accounts. Kept in its own migration because Postgres can't
-- use a new enum value in the same transaction that adds it.
alter type public.user_role add value if not exists 'admin';
