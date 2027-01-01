-- Run once in the Supabase SQL editor BEFORE deploying the invoice-date change.
-- The date an invoice was raised. The payment due date is always calculated as
-- invoice_date + 3 months, so only this one date is stored.
alter table candidates
  add column if not exists invoice_date date;
