import { AppShell } from "@/components/app-shell";
import { PurchaseInvoiceForm } from "@/components/purchase-invoice-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import { op, statusLabel } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { PurchaseInvoiceReversalButton } from "@/components/purchase-invoice-reversal-button";
import { redirect } from "next/navigation";

export default async function PurchasesPage() {
  const locale=await getLocale(); const t=op(locale); const ar=locale==="ar";
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login"); if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:org},{data:suppliers},{data:postingAccounts},{data:taxCodes},{data:invoices},{data:items},{data:roleRows}]=await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id",organizationId).single(),
    supabase.from("contacts").select("id,code,display_name").eq("organization_id",organizationId).in("type",["supplier","both"]).eq("is_active",true).order("code"),
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id",organizationId).in("type",["expense","asset"]).eq("is_active",true).order("code"),
    supabase.from("tax_codes").select("id,code,name,rate").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("purchase_invoices").select("id,invoice_no,invoice_date,due_date,status,subtotal,tax_total,grand_total,currency,contacts(display_name),journal_entry_id,reversal_credit_note_id").eq("organization_id",organizationId).order("created_at",{ascending:false}).limit(50),
    supabase.from("items").select("id,sku,name_en,name_ar,description,kind,purchase_price,expense_account_id,inventory_account_id,purchase_tax_code_id").eq("organization_id",organizationId).eq("is_active",true).order("sku"),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId)
  ]);
  const roleCodes=(roleRows||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]).filter(Boolean).map(String); const canWrite=can(roleCodes,"purchases.write");
  return <AppShell><div className="topline"><div><h1 style={{margin:0}}>{t.purchase.title}</h1><div className="muted">{t.purchase.subtitle}</div></div><span className="badge">{invoices?.length||0} {t.purchase.count}</span></div>
    {canWrite?<PurchaseInvoiceForm organizationId={organizationId} branchId={membership.default_branch_id} appUserId={appUserId} currency={org?.base_currency||"SAR"} suppliers={(suppliers||[]) as any} expenseAccounts={(postingAccounts||[]) as any} taxCodes={(taxCodes||[]).map(x=>({...x,rate:Number(x.rate)})) as any} items={(items||[]).map(x=>({...x,purchase_price:Number(x.purchase_price)})) as any} locale={locale}/>:<div className="message">{ar?"صلاحية قراءة فقط — إنشاء المشتريات غير متاح لهذا الدور.":"Read-only access — purchase creation is unavailable for this role."}</div>}
    {canWrite&&!suppliers?.length&&<section className="panel" style={{marginTop:18}}><strong>{t.purchase.noSupplier}</strong><div className="muted" style={{marginTop:6}}>{t.purchase.noSupplierHint}</div></section>}
    <section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>{t.common.invoice}</th><th>{t.common.supplier}</th><th>{t.common.date}</th><th>{t.common.subtotal}</th><th>{t.purchase.vatInput}</th><th>{t.common.total}</th><th>{t.common.status}</th><th>{t.common.ledger}</th><th>{ar?"إجراء":"Action"}</th></tr></thead><tbody>{(invoices||[]).map(invoice=>{const contact=Array.isArray(invoice.contacts)?invoice.contacts[0]:invoice.contacts,reversed=Boolean(invoice.reversal_credit_note_id);return <tr key={invoice.id}><td>{invoice.invoice_no}</td><td>{contact?.display_name||"—"}</td><td>{formatDate(invoice.invoice_date,locale)}</td><td>{formatMoney(Number(invoice.subtotal),invoice.currency,locale)}</td><td>{formatMoney(Number(invoice.tax_total),invoice.currency,locale)}</td><td><strong>{formatMoney(Number(invoice.grand_total),invoice.currency,locale)}</strong></td><td><span className="badge">{statusLabel(reversed?"reversed":invoice.status,locale)}</span></td><td>{invoice.journal_entry_id?t.common.posted:"—"}</td><td>{canWrite&&invoice.status==="posted"&&!reversed?<PurchaseInvoiceReversalButton invoiceId={invoice.id} locale={locale}/>:"—"}</td></tr>})}</tbody></table></section>
  </AppShell>;
}
