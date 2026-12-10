-- Do not infer VAT registration from arbitrary legacy text such as '-'.
update public.contacts set is_vat_registered=false where is_vat_registered=true and coalesce(tax_number,'') !~ '^[0-9]{15}$';
