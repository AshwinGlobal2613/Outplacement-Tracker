-- Counters behind login / password-reset rate limiting (see lib/rate-limit.ts).
create table if not exists rate_limits (
  key          text primary key,
  count        integer not null default 0,
  window_start timestamptz not null default now()
);
-- Only the server (service role) touches this table; keep it closed to the public API.
alter table rate_limits enable row level security;
