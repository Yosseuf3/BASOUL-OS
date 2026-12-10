create or replace function public.create_and_post_sales_invoice(
  p_organization_id uuid,
  p_branch_id uuid,
  p_customer_id uuid,
  p_invoice_date date,
  p_due_date date,
  p_currency text,
  p_document_type text,
  p_lines jsonb,
  p_user_id uuid default null
)
returns jsonb
language plpgsql
set search_path to 'public','pg_temp'
as $function$
declare
  v_invoice_id uuid;
  v_invoice_no text;
  v_temp_no text;
  v_zatca_enabled boolean;
  v_line jsonb;
  v_line_no integer := 0;
  v_item_id uuid;
  v_description text;
  v_account_id uuid;
  v_qty numeric(20,6);
  v_price numeric(20,6);
  v_discount numeric(20,4);
  v_tax_id uuid;
  v_tax_rate numeric(12,6);
  v_net numeric(20,4);
  v_tax numeric(20,4);
  v_total numeric(20,4);
  v_subtotal numeric(20,4) := 0;
  v_tax_total numeric(20,4) := 0;
  v_grand_total numeric(20,4) := 0;
  v_entry_id uuid;
  v_issued_at timestamptz;
  v_status public.document_status;
begin
  if p_invoice_date is null then raise exception 'Invoice date is required'; end if;
  if p_document_type not in ('standard','simplified') then raise exception 'Invalid sales invoice document type'; end if;
  if jsonb_typeof(p_lines) <> 'array' or jsonb_array_length(p_lines)=0 then raise exception 'Sales invoice requires at least one line'; end if;
  if coalesce(trim(p_currency),'')='' then raise exception 'Currency is required'; end if;

  perform 1 from public.organizations where id=p_organization_id;
  if not found then raise exception 'Organization not found'; end if;
  select coalesce(zatca_phase1_enabled,false) into v_zatca_enabled from public.organizations where id=p_organization_id;

  if p_branch_id is not null then
    perform 1 from public.branches where id=p_branch_id and organization_id=p_organization_id;
    if not found then raise exception 'Branch does not belong to organization'; end if;
  end if;

  perform 1 from public.contacts where id=p_customer_id and organization_id=p_organization_id and type in ('customer','both') and is_active=true;
  if not found then raise exception 'Customer does not belong to organization or is inactive'; end if;

  v_temp_no := 'PENDING-' || replace(gen_random_uuid()::text,'-','');
  insert into public.sales_invoices(
    organization_id,branch_id,invoice_no,customer_id,invoice_date,due_date,currency,exchange_rate,status,subtotal,tax_total,grand_total,zatca_document_type
  ) values(
    p_organization_id,p_branch_id,v_temp_no,p_customer_id,p_invoice_date,p_due_date,upper(left(trim(p_currency),3)),1,'draft',0,0,0,p_document_type
  ) returning id into v_invoice_id;

  for v_line in select value from jsonb_array_elements(p_lines)
  loop
    v_line_no := v_line_no + 1;
    v_item_id := nullif(v_line->>'item_id','')::uuid;
    v_description := trim(coalesce(v_line->>'description',''));
    v_account_id := nullif(v_line->>'revenue_account_id','')::uuid;
    v_qty := coalesce((v_line->>'quantity')::numeric,0);
    v_price := coalesce((v_line->>'unit_price')::numeric,0);
    v_discount := coalesce((v_line->>'discount_amount')::numeric,0);
    v_tax_id := nullif(v_line->>'tax_code_id','')::uuid;

    if v_description='' then raise exception 'Line % requires a description',v_line_no; end if;
    if v_account_id is null then raise exception 'Line % requires a revenue account',v_line_no; end if;
    if v_qty<=0 then raise exception 'Line % quantity must be positive',v_line_no; end if;
    if v_price<0 then raise exception 'Line % unit price cannot be negative',v_line_no; end if;

    perform public.assert_same_organization_account(p_organization_id,v_account_id);

    if v_item_id is not null then
      perform 1 from public.items where id=v_item_id and organization_id=p_organization_id and is_active=true;
      if not found then raise exception 'Line % item does not belong to organization or is inactive',v_line_no; end if;
    end if;

    if v_tax_id is not null then
      select rate into v_tax_rate from public.tax_codes where id=v_tax_id and organization_id=p_organization_id and is_active=true;
      if not found then raise exception 'Line % tax code does not belong to organization or is inactive',v_line_no; end if;
    else
      v_tax_rate := 0;
    end if;

    v_discount := least(greatest(v_discount,0),round(v_qty*v_price,4));
    v_net := round((v_qty*v_price)-v_discount,4);
    v_tax := round(v_net*coalesce(v_tax_rate,0),4);
    v_total := v_net+v_tax;

    insert into public.sales_invoice_lines(
      invoice_id,line_no,item_id,description,revenue_account_id,quantity,unit_price,discount_amount,tax_code_id,line_net,tax_amount,line_total
    ) values(
      v_invoice_id,v_line_no,v_item_id,v_description,v_account_id,v_qty,v_price,v_discount,v_tax_id,v_net,v_tax,v_total
    );

    v_subtotal := v_subtotal+v_net;
    v_tax_total := v_tax_total+v_tax;
    v_grand_total := v_grand_total+v_total;
  end loop;

  update public.sales_invoices
  set subtotal=round(v_subtotal,4),tax_total=round(v_tax_total,4),grand_total=round(v_grand_total,4)
  where id=v_invoice_id;

  if v_zatca_enabled then
    perform public.zatca_assert_sales_invoice_ready(v_invoice_id);
    perform public.zatca_prepare_sales_invoice(v_invoice_id,p_user_id);
  else
    v_invoice_no := public.zatca_next_document_number(p_organization_id,'INV');
    update public.sales_invoices set invoice_no=v_invoice_no where id=v_invoice_id;
  end if;

  v_entry_id := public.post_sales_invoice(v_invoice_id,p_user_id);

  select invoice_no,issued_at,status into v_invoice_no,v_issued_at,v_status
  from public.sales_invoices where id=v_invoice_id;

  return jsonb_build_object(
    'invoice_id',v_invoice_id,
    'invoice_no',v_invoice_no,
    'issued_at',v_issued_at,
    'status',v_status,
    'journal_entry_id',v_entry_id,
    'subtotal',round(v_subtotal,4),
    'tax_total',round(v_tax_total,4),
    'grand_total',round(v_grand_total,4),
    'zatca_enabled',v_zatca_enabled
  );
end;
$function$;

revoke all on function public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid) from public;
grant execute on function public.create_and_post_sales_invoice(uuid,uuid,uuid,date,date,text,text,jsonb,uuid) to authenticated;
