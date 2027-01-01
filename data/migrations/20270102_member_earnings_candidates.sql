-- Run once in the Supabase SQL editor BEFORE deploying multi-candidate earnings.
-- An earning can now be linked to several candidates: [{ "id": "...", "name": "..." }, ...].
-- candidate_id / candidate_name keep the first (primary) candidate for compatibility.
alter table member_earnings
  add column if not exists candidates jsonb not null default '[]'::jsonb;

-- Backfill existing single-candidate earnings
update member_earnings
set candidates = jsonb_build_array(jsonb_build_object('id', candidate_id, 'name', candidate_name))
where candidates = '[]'::jsonb;
