import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { SalesInvoiceFormV12 } from "@/components/sales-invoice-form-v12";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import { op, statusLabel } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { redirect } from "next/navigation";

export default async function SalesPage(){
  const locale=await getLocale(),t=op(locale),ar=locale==="ar";
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login");if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:org},{data:customers},{data:revenueAccounts},{data:taxCodes},{data:invoices},{data:receivableAccount},{data:items},{data:roleRows}]=await Promise.all([
    supabase.from("organizations").select("base_currency,zatca_phase1_enabled").eq("id",organizationId).single(),
    supabase.from("contacts").select("id,code,display_name,tax_number,is_vat_registered").eq("organization_id",organizationId).in("type",["customer","both"]).eq("is_active",true).order("code"),
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id",organizationId).eq("type","revenue").eq("is_active",true).order("code"),
    supabase.from("tax_codes").select("id,code,name,rate").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("sales_invoices").select("id,invoice_no,invoice_date,due_date,status,subtotal,tax_total,grand_total,currency,contacts(display_name),journal_entry_id,zatca_document_type,zatca_uuid,issued_at").eq("organization_id",organizationId).order("created_at",{ascending:false}).limit(50),
    supabase.from("accounts").select("id").eq("organization_id",organizationId).eq("code","1100").maybeSingle(),
    supabase.from("items").select("id,sku,name_en,name_ar,description,sales_price,revenue_account_id,sales_tax_code_id").eq("organization_id",organizationId).eq("is_active",true).order("sku"),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId)
  ]);
  const roleCodes=(roleRows||[]).flatMap((r:any)=>Array.isArray(r.roles)?r.roles.map((x:any)=>x.code):[r.roles?.code]).filter(Boolean).map(String);const canWrite=can(roleCodes,"sales.write");
  const today=new Date().toISOString().slice(0,10),zatcaEnabled=Boolean(org?.zatca_phase1_enabled);
  return <AppShell><div className="topline"><div><span className="eyebrow">BASOUL · SALES {zatcaEnabled?"· ZATCA P1":""}</span><h1 style={{margin:0}}>{t.sales.title}</h1><div className="muted">{ar?"إنشاء الفواتير، إصدار مستندات ZATCA عند التفعيل، ومتابعة التحصيل والإشعارات الدائنة.":"Create invoices, issue ZATCA documents when enabled, and manage collections and credit notes."}</div></div><span className="badge">{zatcaEnabled?(ar?"ZATCA مفعّل":"ZATCA enabled"):`${invoices?.length||0} ${t.sales.count}`}</span></div>
    {canWrite?<SalesInvoiceFormV12 organizationId={organizationId} branchId={membership.default_branch_id} appUserId={appUserId} receivableAccountId={receivableAccount?.id||null} currency={org?.base_currency||"SAR"} locale={locale} zatcaEnabled={zatcaEnabled} customers={(customers||[]) as Customer[]} revenueAccounts={(revenueAccounts||[]) as Account[]} taxCodes={(taxCodes||[]).map(x=>({...x,rate:Number(x.rate)})) as TaxCode[]} items={(items||[]).map(x=>({...x,sales_price:Number(x.sales_price)})) as Item[]}/>:<div className="message">{ar?"صلاحية قراءة فقط — إنشاء أو تعديل المبيعات غير متاح لهذا الدور.":"Read-only access — sales creation and modification are unavailable for this role."}</div>}
    <section className="panel tableWrap" style={{marginTop:18}}><table className="table"><thead><tr><th>{t.common.invoice}</th><th>{ar?"النوع":"Type"}</th><th>{t.common.customer}</th><th>{t.common.date}</th><th>{t.common.total}</th><th>{t.common.status}</th><th>{t.common.ledger}</th><th>{ar?"الإجراءات":"Actions"}</th></tr></thead><tbody>{(invoices||[]).map(invoice=>{const contact=Array.isArray(invoice.contacts)?invoice.contacts[0]:invoice.contacts;const overdue=Boolean(invoice.status!=="draft"&&invoice.due_date&&invoice.due_date<today&&!['paid','void'].includes(invoice.status));const label=overdue?(ar?"متأخرة":"Overdue"):statusLabel(invoice.status,locale);const open=!['paid','void','draft'].includes(invoice.status);const type=invoice.zatca_document_type==="simplified"?(ar?"مبسطة":"Simplified"):(ar?"ضريبية":"Tax");return <tr key={invoice.id}><td><strong>{invoice.invoice_no}</strong>{invoice.zatca_uuid&&<div className="muted" style={{fontSize:9}}>ZATCA · {String(invoice.zatca_uuid).slice(0,8)}</div>}</td><td>{type}{invoice.issued_at&&<div className="muted" style={{fontSize:10}}>{ar?"مُصدرة إلكترونيًا":"E-issued"}</div>}</td><td>{contact?.display_name||"—"}</td><td>{formatDate(invoice.invoice_date,locale)}{invoice.due_date&&<div className="muted" style={{fontSize:11}}>{ar?"استحقاق":"Due"}: {formatDate(invoice.due_date,locale)}</div>}</td><td><strong>{formatMoney(Number(invoice.grand_total),invoice.currency,locale)}</strong></td><td><span className={`badge ${overdue?"badgeDanger":""}`}>{label}</span></td><td>{invoice.journal_entry_id?t.common.posted:"—"}</td><td><div style={{display:"flex",gap:6,flexWrap:"wrap"}}>{invoice.status!=="draft"&&<Link className="tableAction" href={`/sales/${invoice.id}/print`}>{ar?"طباعة":"Print"}</Link>}{canWrite&&invoice.status==="draft"&&<Link className="tableAction" href={`/sales/${invoice.id}/edit`}>{ar?"تحرير المسودة":"Edit draft"}</Link>}{canWrite&&open&&<Link className="tableAction" href={`/receipts?invoice=${encodeURIComponent(invoice.id)}`}>{ar?"تحصيل":"Collect"}</Link>}{canWrite&&open&&<Link className="tableAction" href="/credit-notes">{ar?"إشعار دائن":"Credit note"}</Link>}</div></td></tr>})}</tbody></table></section>
  </AppShell>;
}
type Customer={id:string;code:string;display_name:string;tax_number:string|null;is_vat_registered:boolean};type Account={id:string;code:string;name_en:string;name_ar:string|null};type TaxCode={id:string;code:string;name:string;rate:number};type Item={id:string;sku:string;name_en:string;name_ar:string|null;description:string|null;sales_price:number;revenue_account_id:string|null;sales_tax_code_id:string|null};
