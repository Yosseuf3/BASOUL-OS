import { AppShell } from "@/components/app-shell";
import { SupplierPaymentForm } from "@/components/supplier-payment-form";
import { GeneralDisbursementForm } from "@/components/general-disbursement-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import { op, statusLabel } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { redirect } from "next/navigation";

type Account={id:string;code:string;name_en:string;name_ar:string|null;account_class:string|null;type:string};

export default async function DisbursementsPage(){
  const locale=await getLocale(),t=op(locale),ar=locale==="ar";
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login");if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const{data:userRoles}=await supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId);
  const roleCodes=(userRoles||[]).flatMap((x:any)=>Array.isArray(x.roles)?x.roles.map((r:any)=>r.code):x.roles?.code?[x.roles.code]:[]).map(String);
  const canWrite=can(roleCodes,"payments.write");
  const[{data:org},{data:balances},{data:accounts},{data:payments},{data:costCenters},{data:projects}]=await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id",organizationId).single(),
    supabase.from("purchase_invoice_balance_v").select("invoice_id,invoice_no,supplier_id,outstanding_amount").eq("organization_id",organizationId).gt("outstanding_amount",0).order("invoice_date"),
    supabase.from("accounts").select("id,code,name_en,name_ar,account_class,type,allow_manual_posting,is_control_account").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("payments").select("id,payment_no,payment_date,amount,currency,status,reference,contacts(display_name),journal_entry_id").eq("organization_id",organizationId).eq("direction","outflow").order("created_at",{ascending:false}).limit(50),
    supabase.from("cost_centers").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("projects").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code")
  ]);
  const allAccounts=(accounts||[]) as any[];
  const cashAccounts=allAccounts.filter(a=>a.type==="asset"&&["cash","banks"].includes(a.account_class||"")&&a.allow_manual_posting&&!a.is_control_account) as Account[];
  const postingAccounts=allAccounts.filter(a=>["asset","liability","equity","expense"].includes(a.type)&&a.allow_manual_posting&&!a.is_control_account&&!["cash","banks"].includes(a.account_class||"")) as Account[];
  const supplierIds=[...new Set((balances||[]).map(b=>b.supplier_id))];
  const{data:suppliers}=supplierIds.length?await supabase.from("contacts").select("id,display_name").in("id",supplierIds):{data:[] as {id:string;display_name:string}[]};
  const supplierMap=new Map((suppliers||[]).map(s=>[s.id,s.display_name]));
  const invoiceOptions=(balances||[]).map(b=>({invoice_id:b.invoice_id,invoice_no:b.invoice_no,supplier_id:b.supplier_id,supplier_name:supplierMap.get(b.supplier_id)||(ar?"مورد":"Supplier"),outstanding_amount:Number(b.outstanding_amount)}));
  const currency=org?.base_currency||"SAR";
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · DISBURSEMENTS</span><h1 style={{margin:0}}>{ar?"سندات الصرف":"Disbursement vouchers"}</h1><div className="muted">{ar?"صرف عام للمنشأة وتسويات الموردين مع قيد محاسبي ومراكز تكلفة ومشروعات.":"General business disbursements and supplier settlements with ledger, cost-center and project linkage."}</div></div><span className="badge">{payments?.length||0} {ar?"سند":"vouchers"}</span></div>
    {canWrite?<>
      <GeneralDisbursementForm organizationId={organizationId} branchId={membership.default_branch_id} appUserId={appUserId} locale={locale} cashAccounts={cashAccounts} postingAccounts={postingAccounts} costCenters={(costCenters||[]) as any} projects={(projects||[]) as any}/>
      {invoiceOptions.length>0&&<section style={{marginTop:18}}><SupplierPaymentForm organizationId={organizationId} branchId={membership.default_branch_id} appUserId={appUserId} currency={currency} invoices={invoiceOptions} cashAccounts={cashAccounts} locale={locale}/></section>}
    </>:<section className="panel" style={{marginTop:18}}><strong>{ar?"وضع القراءة فقط":"Read-only access"}</strong><div className="muted">{ar?"يمكنك مراجعة سندات الصرف، لكن دورك لا يسمح بإنشاء سند جديد.":"You can review disbursement vouchers, but your role cannot create a new voucher."}</div></section>}
    <section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>{ar?"رقم سند الصرف":"Voucher no."}</th><th>{ar?"المستفيد / المورد":"Beneficiary / supplier"}</th><th>{t.common.date}</th><th>{t.common.amount}</th><th>{t.common.status}</th><th>{t.common.reference}</th><th>{t.common.ledger}</th></tr></thead><tbody>{(payments||[]).map(payment=>{const contact=Array.isArray(payment.contacts)?payment.contacts[0]:payment.contacts;return <tr key={payment.id}><td>{payment.payment_no}</td><td>{contact?.display_name||"—"}</td><td>{formatDate(payment.payment_date,locale)}</td><td><strong>{formatMoney(Number(payment.amount),payment.currency,locale)}</strong></td><td><span className="badge">{statusLabel(payment.status,locale)}</span></td><td>{payment.reference||"—"}</td><td>{payment.journal_entry_id?t.common.posted:"—"}</td></tr>})}</tbody></table></section>
  </AppShell>;
}
