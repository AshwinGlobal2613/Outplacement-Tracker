  -- Assigned staff are now stored by user id (the Lead Coach / Support text columns stay for display).
  -- Run the backfill afterwards:  npx tsx scripts/backfill-assignments.ts --apply
  alter table candidates add column if not exists lead_coach_ids jsonb not null default '[]'::jsonb;
  alter table candidates add column if not exists support_ids jsonb not null default '[]'::jsonb;
