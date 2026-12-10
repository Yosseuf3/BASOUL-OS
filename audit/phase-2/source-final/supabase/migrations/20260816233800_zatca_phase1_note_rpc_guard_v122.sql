alter function public.post_credit_note(uuid,uuid) rename to post_credit_note_core;
create or replace function public.post_credit_note(p_credit_note_id uuid,p_user_id uuid default null)
returns uuid language plpgsql set search_path=public,pg_temp as $$declare k text;begin select adjustment_kind into k from public.credit_notes where id=p_credit_note_id; if k is null then raise exception 'Credit note not found'; end if; if k<>'credit' then raise exception 'Debit notes must use post_sales_debit_note'; end if; return public.post_credit_note_core(p_credit_note_id,p_user_id); end$$;
