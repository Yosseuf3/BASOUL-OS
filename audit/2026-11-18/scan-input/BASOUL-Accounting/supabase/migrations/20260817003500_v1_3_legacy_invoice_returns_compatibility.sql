create or replace function public.zatca_validate_sales_adjustment_note(p_note_id uuid)
returns jsonb
language plpgsql
stable security definer
set search_path to 'public','pg_temp'
as $function$
declare
 n public.credit_notes%rowtype;
 s public.sales_invoices%rowtype;
 o public.organizations%rowtype;
 c public.contacts%rowtype;
 lc int; sn numeric; st numeric; sg numeric; checks jsonb; ok boolean;
 legacy_posted_source boolean := false;
begin
 select * into n from public.credit_notes where id=p_note_id;
 if not found then raise exception 'Adjustment note not found'; end if;
 select * into o from public.organizations where id=n.organization_id;
 select * into c from public.contacts where id=n.contact_id and organization_id=n.organization_id;
 if n.source_sales_invoice_id is not null then
   select * into s from public.sales_invoices where id=n.source_sales_invoice_id and organization_id=n.organization_id;
 end if;
 if s.id is not null then
   legacy_posted_source := s.journal_entry_id is not null
     and s.issued_at is null
     and s.zatca_uuid is null
     and s.zatca_compliance_version is null
     and s.created_at < timestamptz '2026-08-16 22:34:19+00';
 end if;
 select count(*),coalesce(sum(line_net),0),coalesce(sum(tax_amount),0),coalesce(sum(line_total),0)
 into lc,sn,st,sg from public.credit_note_lines where credit_note_id=n.id;
 checks:=jsonb_build_array(
  jsonb_build_object('code','seller_legal_name','ok',coalesce(trim(o.legal_name),'')<>'','severity','error'),
  jsonb_build_object('code','seller_vat','ok',coalesce(o.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','seller_address','ok',coalesce(trim(o.address_line),'')<>'' and coalesce(trim(o.city),'')<>'' and coalesce(trim(o.country),'')<>'','severity','error'),
  jsonb_build_object('code','sales_note','ok',n.note_type='sales','severity','error'),
  jsonb_build_object('code','adjustment_kind','ok',n.adjustment_kind in('credit','debit'),'severity','error'),
  jsonb_build_object('code','reason','ok',coalesce(trim(n.reason),'')<>'','severity','error'),
  jsonb_build_object('code','source_invoice','ok',s.id is not null,'severity','error'),
  jsonb_build_object('code','source_invoice_issued','ok',s.id is not null and (not coalesce(o.zatca_phase1_enabled,false) or s.issued_at is not null or legacy_posted_source),'severity','error'),
  jsonb_build_object('code','source_invoice_legacy','ok',not legacy_posted_source or s.journal_entry_id is not null,'severity','control'),
  jsonb_build_object('code','document_type_inherited','ok',s.id is not null and n.zatca_document_type is not distinct from s.zatca_document_type,'severity','error'),
  jsonb_build_object('code','customer_match','ok',s.id is not null and n.contact_id=s.customer_id,'severity','error'),
  jsonb_build_object('code','buyer_vat_when_registered','ok',coalesce(s.zatca_document_type,n.zatca_document_type)='simplified' or not coalesce(c.is_vat_registered,false) or coalesce(c.tax_number,'')~'^[0-9]{15}$','severity','error'),
  jsonb_build_object('code','note_lines','ok',lc>0,'severity','error'),
  jsonb_build_object('code','header_line_totals','ok',abs(sn-n.subtotal)<=0.01 and abs(st-n.tax_total)<=0.01 and abs(sg-n.grand_total)<=0.01,'severity','error'),
  jsonb_build_object('code','single_sequence','ok',true,'severity','control'),
  jsonb_build_object('code','post_issue_immutability','ok',true,'severity','control'),
  jsonb_build_object('code','electronic_storage','ok',true,'severity','control'),
  jsonb_build_object('code','simplified_qr_on_issue','ok',coalesce(s.zatca_document_type,n.zatca_document_type)<>'simplified' or n.issued_at is null or coalesce(n.zatca_qr_payload,'')<>'','severity','error')
 );
 select bool_and(coalesce((x->>'ok')::boolean,false)) into ok from jsonb_array_elements(checks) x where x->>'severity'='error';
 return jsonb_build_object('valid',coalesce(ok,false),'note_id',n.id,'adjustment_kind',n.adjustment_kind,'enabled',coalesce(o.zatca_phase1_enabled,false),'legacy_source',legacy_posted_source,'checks',checks);
end
$function$;
