revoke execute on function public.post_sales_debit_note(uuid,uuid) from public,anon;
revoke execute on function public.post_credit_note(uuid,uuid) from public,anon;
grant execute on function public.post_sales_debit_note(uuid,uuid) to authenticated;
grant execute on function public.post_credit_note(uuid,uuid) to authenticated;
