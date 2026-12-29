-- Government transactions: widen the status pipeline from 6 to 9.
--
-- Owner decision 2026-12-30 («اضف كل الحالات الظاهرة بالملفات») after
-- exporting his Balady Business requests (48 distinct statuses):
-- cancelled «ملغاة», rejected «مرفوضة» and draft «مسودة» join the
-- pipeline so every observed Balady wording maps to a column.
--
-- NOT applied to production by the PR that introduces this file:
-- applying it is a separate owner-approved gate. Until it is applied,
-- saving a transaction in one of the three new statuses will fail the
-- old check constraint loudly (no silent data loss); the other six
-- statuses keep working exactly as before.
--
-- The original inline check (20261229120000) is named
-- government_transactions_status_check by Postgres convention.
-- transaction_events.from_status/to_status carry no check constraint,
-- so history rows need no change.

alter table public.government_transactions
  drop constraint if exists government_transactions_status_check;

alter table public.government_transactions
  add constraint government_transactions_status_check check (status in (
    'draft','sent_to_office','in_office','at_municipality',
    'approved_awaiting_payment','completed','returned',
    'rejected','cancelled'
  ));
