import { AppShell } from "@/components/app-shell";
import { ReceiptForm } from "@/components/receipt-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import { op, statusLabel } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { redirect } from "next/navigation";

export default async function ReceiptsPage() {
  const locale=await getLocale(),t=op(locale),ar=locale==="ar";
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login");if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const {data:userRoles}=await supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId);
  const roleCodes=(userRoles||[]).flatMap((x:any)=>Array.isArray(x.roles)?x.roles.map((r:any)=>r.code):x.roles?.code?[x.roles.code]:[]).map(String);
  const canWrite=can(roleCodes,"payments.write");
  const [{data:org},{data:balances},{data:cashAccounts},{data:receipts}]=await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id",organizationId).single(),
    supabase.from("sales_invoice_balance_v").select("invoice_id,invoice_no,customer_id,outstanding_amount").eq("organization_id",organizationId).gt("outstanding_amount",0).order("invoice_date"),
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id",organizationId).eq("type","asset").eq("is_active",true).order("code"),
    supabase.from("payments").select("id,payment_no,payment_date,amount,currency,status,reference,contacts(display_name),journal_entry_id").eq("organization_id",organizationId).eq("direction","inflow").order("created_at",{ascending:false}).limit(50)
  ]);
  const customerIds=[...new Set((balances||[]).map(b=>b.customer_id))];
  const{data:customers}=customerIds.length?await supabase.from("contacts").select("id,display_name").in("id",customerIds):{data:[] as {id:string;display_name:string}[]};
  const customerMap=new Map((customers||[]).map(c=>[c.id,c.display_name]));
  const invoiceOptions=(balances||[]).map(b=>({invoice_id:b.invoice_id,invoice_no:b.invoice_no,customer_id:b.customer_id,customer_name:customerMap.get(b.customer_id)||(ar?"عميل":"Customer"),outstanding_amount:Number(b.outstanding_amount)}));
  return <AppShell><div className="topline"><div><h1 style={{margin:0}}>{t.receipt.title}</h1><div className="muted">{t.receipt.subtitle}</div></div><span className="badge">{receipts?.length||0} {t.receipt.count}</span></div>{canWrite?<ReceiptForm organizationId={organizationId} branchId={membership.default_branch_id} appUserId={appUserId} currency={org?.base_currency||"SAR"} invoices={invoiceOptions} cashAccounts={(cashAccounts||[]) as {id:string;code:string;name_en:string;name_ar:string|null}[]} locale={locale}/>:<section className="panel" style={{marginTop:18}}><strong>{ar?"وضع القراءة فقط":"Read-only access"}</strong><div className="muted">{ar?"يمكنك مراجعة التحصيلات، لكن دورك لا يسمح بإنشاء تحصيل جديد.":"You can review receipts, but your role cannot create a new receipt."}</div></section>}<section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>{t.receipt.receiptNo}</th><th>{t.common.customer}</th><th>{t.common.date}</th><th>{t.common.amount}</th><th>{t.common.status}</th><th>{t.common.reference}</th><th>{t.common.ledger}</th></tr></thead><tbody>{(receipts||[]).map(receipt=>{const contact=Array.isArray(receipt.contacts)?receipt.contacts[0]:receipt.contacts;return <tr key={receipt.id}><td>{receipt.payment_no}</td><td>{contact?.display_name||"—"}</td><td>{formatDate(receipt.payment_date,locale)}</td><td><strong>{formatMoney(Number(receipt.amount),receipt.currency,locale)}</strong></td><td><span className="badge">{statusLabel(receipt.status,locale)}</span></td><td>{receipt.reference||"—"}</td><td>{receipt.journal_entry_id?t.common.posted:"—"}</td></tr>})}</tbody></table></section></AppShell>;
}
