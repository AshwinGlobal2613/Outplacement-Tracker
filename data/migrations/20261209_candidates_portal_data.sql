-- Run once in the Supabase SQL editor before deploying the portal persistence change.
alter table candidates
  add column if not exists portal_data jsonb not null default '{}'::jsonb;
