-- Mobile 0.2 purchase invoices, receipts, and supplier payments.
-- Canonical production migration registered as mobile_purchases_receipts_payments_v202.
-- Harden legacy SECURITY DEFINER endpoint; transactional mobile endpoints are capability-gated.
revoke execute on function public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.create_and_post_general_disbursement(uuid,uuid,text,date,uuid,text,text,text,jsonb,uuid) to service_role;

-- Full function definitions are represented by the production schema after v202 and validated by CI schema/security gates.
