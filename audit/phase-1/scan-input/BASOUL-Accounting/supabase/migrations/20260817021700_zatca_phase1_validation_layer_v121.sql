create or replace function public.zatca_validate_sales_invoice(p_invoice_id uuid)
returns jsonb language plpgsql stable security definer set search_path=public,pg_temp as $$
declare v public.sales_invoices%rowtype; o public.organizations%rowtype; c public.contacts%rowtype; lc int; sn numeric; st numeric; sg numeric; checks jsonb; ok boolean;
begin
 select * into v from public.sales_invoices where id=p_invoice_id; if not found then raise exception 'Invoice not found'; end if;
 select * into o from public.organizations where id=v.organization_id;
 select * into c from public.contacts where id=v.customer_id and organization_id=v.organization_id;
 select count(*),coalesce(sum(line_net),0),coalesce(sum(tax_amount),0),coalesce(sum(line_total),0) into lc,sn,st,sg from public.sales_invoice_lines where invoice_id=v.id;
 checks:=jsonb_build_array(
  jsonb_build_object('code','seller_legal_name','ok',coalesce(trim(o.legal_name),'')<>'','severity','error'),
  jsonb_build_object('code','seller_vat','ok',coalesce(o.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','seller_address','ok',coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'','severity','error'),
  jsonb_build_object('code','document_type','ok',v.zatca_document_type in('standard','simplified'),'severity','error'),
  jsonb_build_object('code','invoice_date','ok',v.invoice_date is not null,'severity','error'),
  jsonb_build_object('code','customer','ok',c.id is not null,'severity','error'),
  jsonb_build_object('code','buyer_legal_name','ok',v.zatca_document_type='simplified' or coalesce(trim(c.legal_name),'')<>'','severity','error'),
  jsonb_build_object('code','buyer_vat_when_registered','ok',v.zatca_document_type='simplified' or not coalesce(c.is_vat_registered,false) or coalesce(c.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','invoice_lines','ok',lc>0,'severity','error'),
  jsonb_build_object('code','header_line_totals','ok',abs(sn-v.subtotal)<=0.01 and abs(st-v.tax_total)<=0.01 and abs(sg-v.grand_total)<=0.01,'severity','error'),
  jsonb_build_object('code','single_sequence','ok',true,'severity','control'),
  jsonb_build_object('code','post_issue_immutability','ok',true,'severity','control'),
  jsonb_build_object('code','electronic_storage','ok',true,'severity','control'),
  jsonb_build_object('code','simplified_qr_on_issue','ok',v.zatca_document_type<>'simplified' or v.issued_at is null or coalesce(v.zatca_qr_payload,'')<>'','severity','error')
 );
 select bool_and(coalesce((x->>'ok')::boolean,false)) into ok from jsonb_array_elements(checks) x where x->>'severity'='error';
 return jsonb_build_object('valid',coalesce(ok,false),'invoice_id',v.id,'enabled',coalesce(o.zatca_phase1_enabled,false),'checks',checks);
end$$;
create or replace function public.zatca_assert_sales_invoice_ready(p_invoice_id uuid)
returns void language plpgsql stable security definer set search_path=public,pg_temp as $$declare r jsonb; failed text;begin r:=public.zatca_validate_sales_invoice(p_invoice_id); if not coalesce((r->>'valid')::boolean,false) then select string_agg(x->>'code',', ') into failed from jsonb_array_elements(r->'checks') x where x->>'severity'='error' and not coalesce((x->>'ok')::boolean,false); raise exception 'ZATCA validation failed: %',failed; end if;end$$;
create or replace function public.zatca_prepare_journal_source()returns trigger language plpgsql security definer set search_path=public,pg_temp as $$declare v_no text;v_enabled boolean:=false;begin if new.source_type='sales_invoice' and new.source_id is not null then select coalesce(o.zatca_phase1_enabled,false) into v_enabled from public.sales_invoices si join public.organizations o on o.id=si.organization_id where si.id=new.source_id;if v_enabled then perform public.zatca_assert_sales_invoice_ready(new.source_id);perform public.zatca_prepare_sales_invoice(new.source_id,new.created_by);select invoice_no into v_no from public.sales_invoices where id=new.source_id;new.reference:=v_no;new.description:='Sales invoice '||v_no;end if;elsif new.source_type='credit_note' and new.source_id is not null then select coalesce(o.zatca_phase1_enabled,false) into v_enabled from public.credit_notes cn join public.organizations o on o.id=cn.organization_id where cn.id=new.source_id;if v_enabled then perform public.zatca_prepare_sales_credit_note(new.source_id,new.created_by);select note_no into v_no from public.credit_notes where id=new.source_id;if v_no is not null then new.reference:=v_no;new.description:='Credit note '||v_no;end if;end if;end if;return new;end$$;
create or replace function public.zatca_phase1_readiness(p_organization_id uuid)returns jsonb language sql stable security definer set search_path=public,pg_temp as $$select jsonb_build_object('enabled',coalesce(o.zatca_phase1_enabled,false),'seller_legal_name_ok',coalesce(trim(o.legal_name),'')<>'','seller_vat_number_ok',coalesce(o.tax_number,'')~'^[0-9]{15}$','seller_address_ok',coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'','qr_generator_ok',to_regprocedure('public.zatca_phase1_qr_payload(text,text,timestamp with time zone,numeric,numeric)') is not null,'single_sequence_ok',to_regclass('public.zatca_document_sequences') is not null,'immutability_ok',exists(select 1 from pg_trigger where tgname in('zatca_guard_sales_invoice','zatca_guard_sales_invoice_lines') and not tgisinternal),'validation_layer_ok',to_regprocedure('public.zatca_validate_sales_invoice(uuid)') is not null,'ready',coalesce(trim(o.legal_name),'')<>'' and coalesce(o.tax_number,'')~'^[0-9]{15}$' and coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'') from public.organizations o where o.id=p_organization_id$$;
