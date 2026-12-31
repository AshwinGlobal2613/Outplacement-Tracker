-- Run once in the Supabase SQL editor before deploying the earnings tracker.
-- One row per payment (or instalment) a team member earns on a candidate programme.
create table if not exists member_earnings (
  id             text primary key,
  user_id        text not null,
  candidate_id   text not null,
  candidate_name text not null default '',
  role           text not null default 'lead_coach',   -- lead_coach | support | other
  amount         numeric(12,2) not null check (amount >= 0),
  currency       text not null default 'AED',
  status         text not null default 'pending',      -- pending | paid
  entry_date     date not null default current_date,   -- when it is due / was paid
  note           text not null default '',
  created_by     text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists member_earnings_user_idx on member_earnings (user_id);
create index if not exists member_earnings_candidate_idx on member_earnings (candidate_id);
