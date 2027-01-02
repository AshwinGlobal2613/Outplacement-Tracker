-- Dated log of updates about a candidate's invoice (added from the "Invoice raised" pop-up).
-- Each entry: { "id": "...", "text": "...", "createdAt": "<ISO timestamp>", "by": "<admin name>" }
alter table candidates add column if not exists invoice_updates jsonb not null default '[]'::jsonb;
