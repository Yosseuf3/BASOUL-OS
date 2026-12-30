-- Government transactions: Balady card/export fields.
--
-- Owner decision 2026-12-30 («اين باقي البيانات من نوع المعامله و اسم
-- العميل و تاريخ الإنشاء و حاله اخر حركة»): reading number+status only
-- is not enough. The extension and the Balady export carry the service
-- wording, beneficiary, city, request date and last movement; these
-- columns hold them (owner_name and received_date already exist).
--
-- NOT applied to production by the PR that introduces this file:
-- applying it is a separate owner-approved gate, and it must be
-- applied BEFORE the web code that writes these columns is deployed,
-- or confirmed saves fail loudly on the missing columns.

alter table public.government_transactions
  add column if not exists service_name text
    check (service_name is null or char_length(service_name) <= 240),
  add column if not exists city text
    check (city is null or char_length(city) <= 120),
  add column if not exists last_movement_text text
    check (last_movement_text is null or char_length(last_movement_text) <= 240),
  add column if not exists last_movement_at timestamptz;
