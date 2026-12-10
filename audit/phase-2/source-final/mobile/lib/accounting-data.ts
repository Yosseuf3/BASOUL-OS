import { supabase } from "@/lib/supabase";

export type ContactSummary = {
  id: string;
  code: string;
  display_name: string;
  type: "customer" | "supplier" | "both";
  tax_number: string | null;
  email: string | null;
  phone: string | null;
  city: string | null;
  region: string | null;
  is_active: boolean;
};

export type ContactWriteInput = {
  code: string;
  display_name: string;
  legal_name?: string | null;
  tax_number?: string | null;
  email?: string | null;
  phone?: string | null;
  city?: string | null;
  region?: string | null;
  is_active?: boolean;
};

export type InvoiceSummary = {
  id: string;
  invoice_no: string;
  invoice_date: string;
  due_date: string | null;
  status: string;
  grand_total: number;
  currency: string;
  contact_name: string | null;
};

export type InvoiceDetail = InvoiceSummary & {
  kind: "sales" | "purchases";
  subtotal: number;
  tax_total: number;
  paid_amount: number;
  credited_amount: number;
  outstanding_amount: number;
  reversed: boolean;
};

export function purchaseReversalEligibility(invoice: InvoiceDetail) {
  if (invoice.kind !== "purchases") return { eligible: false, reason: "العكس المحاسبي متاح لفواتير المشتريات فقط." };
  if (invoice.reversed || invoice.status === "reversed") return { eligible: false, reason: "تم عكس هذه الفاتورة محاسبيًا بالفعل." };
  if (invoice.status === "draft") return { eligible: false, reason: "لا يمكن عكس فاتورة مسودة." };
  if (invoice.status !== "posted") return { eligible: false, reason: "لا يمكن عكس فاتورة مسددة أو مسددة جزئيًا." };
  if (Math.abs(invoice.paid_amount) > 0.005) return { eligible: false, reason: "لا يمكن عكس فاتورة لها دفعات أو تسويات." };
  if (Math.abs(invoice.outstanding_amount - invoice.grand_total) > 0.005) return { eligible: false, reason: "يشترط أن يكون كامل مبلغ الفاتورة مستحقًا للعكس." };
  return { eligible: true, reason: null };
}

export type PaymentSummary = {
  id: string;
  payment_no: string;
  payment_date: string;
  amount: number;
  currency: string;
  status: string;
  reference: string | null;
  contact_name: string | null;
  posted: boolean;
};

export type TrialBalanceRow = {
  account_id: string;
  code: string;
  name: string;
  debit: number;
  credit: number;
};

export type TrialBalanceSummary = {
  rows: TrialBalanceRow[];
  totalDebit: number;
  totalCredit: number;
  difference: number;
  balanced: boolean;
  currency: string;
};

export type MobileDashboardSummary = {
  customers: number;
  suppliers: number;
  salesInvoices: number;
  purchaseInvoices: number;
};

export async function loadDashboardSummary(organizationId: string): Promise<MobileDashboardSummary> {
  const [customers, suppliers, salesInvoices, purchaseInvoices] = await Promise.all([
    supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).in("type", ["customer", "both"]).eq("is_active", true),
    supabase.from("contacts").select("id", { count: "exact", head: true }).eq("organization_id", organizationId).in("type", ["supplier", "both"]).eq("is_active", true),
    supabase.from("sales_invoices").select("id", { count: "exact", head: true }).eq("organization_id", organizationId),
    supabase.from("purchase_invoices").select("id", { count: "exact", head: true }).eq("organization_id", organizationId),
  ]);

  const firstError = [customers.error, suppliers.error, salesInvoices.error, purchaseInvoices.error].find(Boolean);
  if (firstError) throw firstError;

  return {
    customers: customers.count ?? 0,
    suppliers: suppliers.count ?? 0,
    salesInvoices: salesInvoices.count ?? 0,
    purchaseInvoices: purchaseInvoices.count ?? 0,
  };
}

export async function listContacts(organizationId: string, kind: "customer" | "supplier") {
  const acceptedTypes = kind === "customer" ? ["customer", "both"] : ["supplier", "both"];
  const { data, error } = await supabase
    .from("contacts")
    .select("id,code,display_name,type,tax_number,email,phone,city,region,is_active")
    .eq("organization_id", organizationId)
    .in("type", acceptedTypes)
    .order("code")
    .limit(100);

  if (error) throw error;
  return (data ?? []) as ContactSummary[];
}

export async function listInvoices(organizationId: string, kind: "sales" | "purchases") {
  const table = kind === "sales" ? "sales_invoices" : "purchase_invoices";
  const { data, error } = await supabase
    .from(table)
    .select(kind === "purchases" ? "id,invoice_no,invoice_date,due_date,status,grand_total,currency,reversal_credit_note_id,contacts(display_name)" : "id,invoice_no,invoice_date,due_date,status,grand_total,currency,contacts(display_name)")
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row: any) => {
    const contact = Array.isArray(row.contacts) ? row.contacts[0] : row.contacts;
    return {
      id: String(row.id),
      invoice_no: String(row.invoice_no),
      invoice_date: String(row.invoice_date),
      due_date: row.due_date ? String(row.due_date) : null,
      status: row.reversal_credit_note_id ? "reversed" : String(row.status),
      grand_total: Number(row.grand_total ?? 0),
      currency: String(row.currency ?? "SAR"),
      contact_name: contact?.display_name ? String(contact.display_name) : null,
    } satisfies InvoiceSummary;
  });
}

export async function loadInvoiceDetail(organizationId: string, kind: "sales" | "purchases", invoiceId: string): Promise<InvoiceDetail> {
  const table = kind === "sales" ? "sales_invoices" : "purchase_invoices";
  const balanceView = kind === "sales" ? "sales_invoice_balance_v" : "purchase_invoice_balance_v";
  const { data: invoice, error: invoiceError } = await supabase
    .from(table)
    .select(kind === "purchases"
      ? "id,invoice_no,invoice_date,due_date,status,subtotal,tax_total,grand_total,currency,reversal_credit_note_id,contacts(display_name)"
      : "id,invoice_no,invoice_date,due_date,status,subtotal,tax_total,grand_total,currency,contacts(display_name)")
    .eq("organization_id", organizationId)
    .eq("id", invoiceId)
    .single();
  if (invoiceError) throw invoiceError;

  const { data: balance, error: balanceError } = await supabase
    .from(balanceView)
    .select("paid_amount,credited_amount,outstanding_amount")
    .eq("organization_id", organizationId)
    .eq("invoice_id", invoiceId)
    .maybeSingle();
  if (balanceError) throw balanceError;

  const row = invoice as any;
  const contact = Array.isArray(row.contacts) ? row.contacts[0] : row.contacts;
  const reversed = kind === "purchases" && Boolean(row.reversal_credit_note_id);
  const total = Number(row.grand_total ?? 0);
  return {
    id: String(row.id),
    kind,
    invoice_no: String(row.invoice_no),
    invoice_date: String(row.invoice_date),
    due_date: row.due_date ? String(row.due_date) : null,
    status: reversed ? "reversed" : String(row.status),
    subtotal: Number(row.subtotal ?? 0),
    tax_total: Number(row.tax_total ?? 0),
    grand_total: total,
    currency: String(row.currency ?? "SAR"),
    contact_name: contact?.display_name ? String(contact.display_name) : null,
    paid_amount: Number(balance?.paid_amount ?? 0),
    credited_amount: Number(balance?.credited_amount ?? 0),
    outstanding_amount: Number(balance?.outstanding_amount ?? (row.status === "draft" ? total : 0)),
    reversed,
  };
}

export async function listReceipts(organizationId: string) {
  const { data, error } = await supabase
    .from("payments")
    .select("id,payment_no,payment_date,amount,currency,status,reference,contacts(display_name),journal_entry_id")
    .eq("organization_id", organizationId)
    .eq("direction", "inflow")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;

  return (data ?? []).map((row: any) => {
    const contact = Array.isArray(row.contacts) ? row.contacts[0] : row.contacts;
    return {
      id: String(row.id),
      payment_no: String(row.payment_no),
      payment_date: String(row.payment_date),
      amount: Number(row.amount ?? 0),
      currency: String(row.currency ?? "SAR"),
      status: String(row.status),
      reference: row.reference ? String(row.reference) : null,
      contact_name: contact?.display_name ? String(contact.display_name) : null,
      posted: Boolean(row.journal_entry_id),
    } satisfies PaymentSummary;
  });
}

export async function loadTrialBalance(organizationId: string): Promise<TrialBalanceSummary> {
  const today = new Date().toISOString().slice(0, 10);
  const [{ data: org, error: orgError }, { data: accounts, error: accountsError }, { data: entries, error: entriesError }] = await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id", organizationId).single(),
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id", organizationId).order("code"),
    supabase.from("journal_entries").select("id,entry_date,status").eq("organization_id", organizationId).in("status", ["posted", "reversed"]).lte("entry_date", today),
  ]);

  if (orgError) throw orgError;
  if (accountsError) throw accountsError;
  if (entriesError) throw entriesError;

  const entryIds = (entries ?? []).map((entry: any) => String(entry.id));
  const balances = new Map<string, number>();

  for (let index = 0; index < entryIds.length; index += 200) {
    const chunk = entryIds.slice(index, index + 200);
    if (!chunk.length) continue;
    const { data: lines, error } = await supabase
      .from("journal_lines")
      .select("account_id,debit_base,credit_base")
      .in("journal_entry_id", chunk);
    if (error) throw error;
    for (const line of lines ?? []) {
      const accountId = String(line.account_id);
      const net = Number(line.debit_base ?? 0) - Number(line.credit_base ?? 0);
      balances.set(accountId, (balances.get(accountId) ?? 0) + net);
    }
  }

  const rows: TrialBalanceRow[] = (accounts ?? [])
    .map((account: any) => {
      const balance = balances.get(String(account.id)) ?? 0;
      return {
        account_id: String(account.id),
        code: String(account.code),
        name: String(account.name_ar || account.name_en || account.code),
        debit: Math.max(balance, 0),
        credit: Math.max(-balance, 0),
      };
    })
    .filter((row) => row.debit > 0.0005 || row.credit > 0.0005);

  const totalDebit = rows.reduce((sum, row) => sum + row.debit, 0);
  const totalCredit = rows.reduce((sum, row) => sum + row.credit, 0);
  const difference = totalDebit - totalCredit;

  return {
    rows,
    totalDebit,
    totalCredit,
    difference,
    balanced: Math.abs(difference) < 0.005,
    currency: String(org?.base_currency || "SAR"),
  };
}


async function contactControlAccount(organizationId: string, kind: "customer" | "supplier") {
  const accountClass = kind === "customer" ? "receivables" : "payables";
  const { data, error } = await supabase.from("accounts").select("id").eq("organization_id", organizationId).eq("account_class", accountClass).eq("is_active", true).limit(1).maybeSingle();
  if (error) throw error;
  if (!data?.id) throw new Error(kind === "customer" ? "حساب الذمم المدينة غير مهيأ." : "حساب الذمم الدائنة غير مهيأ.");
  return String(data.id);
}

export async function createContact(organizationId: string, kind: "customer" | "supplier", input: ContactWriteInput) {
  const controlAccountId = await contactControlAccount(organizationId, kind);
  const { data, error } = await supabase.from("contacts").insert({
    organization_id: organizationId,
    type: kind,
    code: input.code.trim(),
    legal_name: (input.legal_name || input.display_name).trim(),
    display_name: input.display_name.trim(),
    tax_number: input.tax_number?.trim() || null,
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    city: input.city?.trim() || null,
    region: input.region?.trim() || null,
    receivable_account_id: kind === "customer" ? controlAccountId : null,
    payable_account_id: kind === "supplier" ? controlAccountId : null,
    is_active: input.is_active ?? true,
  }).select("id").single();
  if (error) throw error;
  return String(data.id);
}

export async function updateContact(organizationId: string, contactId: string, input: ContactWriteInput) {
  const { error } = await supabase.from("contacts").update({
    code: input.code.trim(),
    legal_name: (input.legal_name || input.display_name).trim(),
    display_name: input.display_name.trim(),
    tax_number: input.tax_number?.trim() || null,
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    city: input.city?.trim() || null,
    region: input.region?.trim() || null,
    is_active: input.is_active ?? true,
  }).eq("id", contactId).eq("organization_id", organizationId);
  if (error) throw error;
}


export type SalesInvoiceOption = { id:string; label:string };
export type SalesItemOption = SalesInvoiceOption & { description:string; sales_price:number; revenue_account_id:string|null; sales_tax_code_id:string|null };
export type SalesTaxOption = SalesInvoiceOption & { rate:number };
export type SalesDraftLine = { item_id:string|null; description:string; revenue_account_id:string|null; quantity:number; unit_price:number; discount_amount:number; tax_code_id:string|null };
export type SalesDraftInput = { invoice_id?:string|null; branch_id?:string|null; customer_id:string; invoice_date:string; due_date?:string|null; currency:string; document_type:"standard"|"simplified"; lines:SalesDraftLine[] };

export async function loadSalesInvoiceOptions(organizationId:string) {
  const [customers,branches,items,taxes,settings]=await Promise.all([
    supabase.from("contacts").select("id,display_name,code").eq("organization_id",organizationId).in("type",["customer","both"]).eq("is_active",true).order("display_name"),
    supabase.from("branches").select("id,name,code").eq("organization_id",organizationId).eq("is_active",true).order("name"),
    supabase.from("items").select("id,sku,name_ar,name_en,description,sales_price,revenue_account_id,sales_tax_code_id").eq("organization_id",organizationId).eq("is_active",true).order("sku").limit(250),
    supabase.from("tax_codes").select("id,code,name,rate").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("accounting_settings").select("default_sales_revenue_account_id").eq("organization_id",organizationId).maybeSingle(),
  ]);
  const error=[customers.error,branches.error,items.error,taxes.error,settings.error].find(Boolean); if(error) throw error;
  return {
    customers:(customers.data??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.display_name}`})),
    branches:(branches.data??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.name}`})),
    items:(items.data??[]).map((x:any)=>({id:String(x.id),label:`${x.sku} · ${x.name_ar||x.name_en}`,description:String(x.description||x.name_ar||x.name_en),sales_price:Number(x.sales_price||0),revenue_account_id:x.revenue_account_id?String(x.revenue_account_id):null,sales_tax_code_id:x.sales_tax_code_id?String(x.sales_tax_code_id):null})),
    taxes:(taxes.data??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.name}`,rate:Number(x.rate||0)})),
    defaultRevenueAccountId:settings.data?.default_sales_revenue_account_id?String(settings.data.default_sales_revenue_account_id):null,
  };
}

export async function loadSalesInvoiceDraft(organizationId:string,invoiceId:string) {
  const [{data:invoice,error:invoiceError},{data:lines,error:linesError}]=await Promise.all([
    supabase.from("sales_invoices").select("id,branch_id,customer_id,invoice_date,due_date,currency,status,zatca_document_type").eq("organization_id",organizationId).eq("id",invoiceId).single(),
    supabase.from("sales_invoice_lines").select("item_id,description,revenue_account_id,quantity,unit_price,discount_amount,tax_code_id").eq("invoice_id",invoiceId).order("line_no"),
  ]);
  if(invoiceError) throw invoiceError; if(linesError) throw linesError; if(invoice.status!=="draft") throw new Error("يمكن تعديل الفواتير المسودة فقط.");
  return {invoice_id:String(invoice.id),branch_id:invoice.branch_id?String(invoice.branch_id):null,customer_id:String(invoice.customer_id),invoice_date:String(invoice.invoice_date),due_date:invoice.due_date?String(invoice.due_date):null,currency:String(invoice.currency),document_type:(invoice.zatca_document_type==="simplified"?"simplified":"standard") as "standard"|"simplified",lines:(lines??[]).map((x:any)=>({item_id:x.item_id?String(x.item_id):null,description:String(x.description),revenue_account_id:x.revenue_account_id?String(x.revenue_account_id):null,quantity:Number(x.quantity),unit_price:Number(x.unit_price),discount_amount:Number(x.discount_amount),tax_code_id:x.tax_code_id?String(x.tax_code_id):null}))} satisfies SalesDraftInput;
}

export async function saveSalesInvoiceDraft(organizationId:string,input:SalesDraftInput) {
  const {data,error}=await supabase.rpc("save_sales_invoice_draft",{p_invoice_id:input.invoice_id||null,p_organization_id:organizationId,p_branch_id:input.branch_id||null,p_customer_id:input.customer_id,p_invoice_date:input.invoice_date,p_due_date:input.due_date||null,p_currency:input.currency,p_document_type:input.document_type,p_lines:input.lines});
  if(error) throw error; return data as {invoice_id:string;status:string;subtotal:number;tax_total:number;grand_total:number};
}

export async function postSalesInvoice(invoiceId:string) {
  const {data,error}=await supabase.rpc("post_sales_invoice_authenticated",{p_invoice_id:invoiceId});
  if(error) throw error; return String(data);
}


export type PurchaseDraftLine={item_id:string|null;description:string;expense_account_id:string|null;quantity:number;unit_price:number;discount_amount:number;tax_code_id:string|null};
export type PurchaseDraftInput={invoice_id?:string|null;branch_id?:string|null;supplier_id:string;invoice_date:string;due_date?:string|null;currency:string;lines:PurchaseDraftLine[]};

export async function loadPurchaseInvoiceOptions(organizationId:string){
 const [suppliers,branches,items,taxes,settings]=await Promise.all([
  supabase.from("contacts").select("id,display_name,code").eq("organization_id",organizationId).in("type",["supplier","both"]).eq("is_active",true).order("display_name"),
  supabase.from("branches").select("id,name,code").eq("organization_id",organizationId).eq("is_active",true).order("name"),
  supabase.from("items").select("id,sku,name_ar,name_en,description,purchase_price,expense_account_id,inventory_account_id,purchase_tax_code_id,track_inventory").eq("organization_id",organizationId).eq("is_active",true).order("sku").limit(250),
  supabase.from("tax_codes").select("id,code,name,rate").eq("organization_id",organizationId).eq("is_active",true).order("code"),
  supabase.from("accounting_settings").select("default_purchase_expense_account_id,default_cash_account_id").eq("organization_id",organizationId).maybeSingle()
 ]);
 const error=[suppliers.error,branches.error,items.error,taxes.error,settings.error].find(Boolean);if(error)throw error;
 return{suppliers:(suppliers.data??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.display_name}`})),branches:(branches.data??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.name}`})),items:(items.data??[]).map((x:any)=>({id:String(x.id),label:`${x.sku} · ${x.name_ar||x.name_en}`,description:String(x.description||x.name_ar||x.name_en),purchase_price:Number(x.purchase_price||0),expense_account_id:x.track_inventory?(x.inventory_account_id?String(x.inventory_account_id):null):(x.expense_account_id?String(x.expense_account_id):null),purchase_tax_code_id:x.purchase_tax_code_id?String(x.purchase_tax_code_id):null})),taxes:(taxes.data??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.name}`,rate:Number(x.rate||0)})),defaultExpenseAccountId:settings.data?.default_purchase_expense_account_id?String(settings.data.default_purchase_expense_account_id):null};
}
export async function loadPurchaseInvoiceDraft(organizationId:string,invoiceId:string){
 const [{data:i,error:e1},{data:l,error:e2}]=await Promise.all([supabase.from("purchase_invoices").select("id,branch_id,supplier_id,invoice_date,due_date,currency,status").eq("organization_id",organizationId).eq("id",invoiceId).single(),supabase.from("purchase_invoice_lines").select("item_id,description,expense_account_id,quantity,unit_price,discount_amount,tax_code_id").eq("invoice_id",invoiceId).order("line_no")]);if(e1)throw e1;if(e2)throw e2;if(i.status!=="draft")throw new Error("يمكن تعديل فواتير المشتريات المسودة فقط.");
 return{invoice_id:String(i.id),branch_id:i.branch_id?String(i.branch_id):null,supplier_id:String(i.supplier_id),invoice_date:String(i.invoice_date),due_date:i.due_date?String(i.due_date):null,currency:String(i.currency),lines:(l??[]).map((x:any)=>({item_id:x.item_id?String(x.item_id):null,description:String(x.description),expense_account_id:String(x.expense_account_id),quantity:Number(x.quantity),unit_price:Number(x.unit_price),discount_amount:Number(x.discount_amount),tax_code_id:x.tax_code_id?String(x.tax_code_id):null}))} satisfies PurchaseDraftInput;
}
export async function savePurchaseInvoiceDraft(organizationId:string,input:PurchaseDraftInput){const{data,error}=await supabase.rpc("save_purchase_invoice_draft",{p_invoice_id:input.invoice_id||null,p_organization_id:organizationId,p_branch_id:input.branch_id||null,p_supplier_id:input.supplier_id,p_invoice_date:input.invoice_date,p_due_date:input.due_date||null,p_currency:input.currency,p_lines:input.lines});if(error)throw error;return data as {invoice_id:string;status:string;subtotal:number;tax_total:number;grand_total:number};}
export async function postPurchaseInvoice(invoiceId:string){const{data,error}=await supabase.rpc("post_purchase_invoice_authenticated",{p_invoice_id:invoiceId});if(error)throw error;return String(data);}
export async function reversePurchaseInvoice(invoiceId:string){
 const{data,error}=await supabase.rpc("reverse_purchase_invoice_authenticated",{p_invoice_id:invoiceId,p_reversal_date:new Date().toISOString().slice(0,10),p_reason:"Android purchase invoice reversal"});
 if(error)throw error;return data as {invoice_id:string;status:"reversed";source_journal_id:string;reversal_journal_id:string};
}

export async function loadSettlementOptions(organizationId:string,kind:"receipt"|"payment"){
 const invoiceTable=kind==="receipt"?"sales_invoice_balance_v":"purchase_invoice_balance_v";
 const contactField=kind==="receipt"?"customer_id":"supplier_id";
 const [{data:invoices,error:e1},{data:accounts,error:e2},{data:branches,error:e3}]=await Promise.all([
  supabase.from(invoiceTable).select(`invoice_id,invoice_no,outstanding_amount,grand_total,${contactField}`).eq("organization_id",organizationId).gt("outstanding_amount",0).order("invoice_no"),
  supabase.from("accounts").select("id,code,name_ar,name_en").eq("organization_id",organizationId).eq("is_active",true).eq("type","asset").in("account_class",["cash","banks"]).eq("allow_manual_posting",true).order("code"),
  supabase.from("branches").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("name")
 ]);if(e1)throw e1;if(e2)throw e2;if(e3)throw e3;
 return{invoices:(invoices??[]).map((x:any)=>({id:String(x.invoice_id),label:`${x.invoice_no} · ${Number(x.outstanding_amount).toFixed(2)} SAR`,outstanding:Number(x.outstanding_amount)})),accounts:(accounts??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.name_ar||x.name_en}`})),branches:(branches??[]).map((x:any)=>({id:String(x.id),label:`${x.code} · ${x.name}`}))};
}
export async function createInvoiceSettlement(organizationId:string,kind:"receipt"|"payment",input:{branch_id:string|null;invoice_id:string;payment_no:string;payment_date:string;bank_account_id:string;amount:number;reference?:string|null}){
 const fn=kind==="receipt"?"create_sales_receipt_authenticated":"create_supplier_payment_authenticated";const{data,error}=await supabase.rpc(fn,{p_organization_id:organizationId,p_branch_id:input.branch_id,p_invoice_id:input.invoice_id,p_payment_no:input.payment_no,p_payment_date:input.payment_date,p_bank_account_id:input.bank_account_id,p_amount:input.amount,p_reference:input.reference||null});if(error)throw error;return String(data);
}
