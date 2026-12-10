import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate, formatMoney } from "@/lib/i18n";
import { redirect } from "next/navigation";

export const dynamic="force-dynamic";
export const revalidate=0;

type BalanceRow={invoice_id:string;invoice_no:string;customer_id?:string;supplier_id?:string;outstanding_amount:number|string|null};
type InvoiceMeta={id:string;invoice_date:string;due_date:string|null;currency:string;contacts:{display_name?:string}|{display_name?:string}[]|null};

function bucket(due:string|null){if(!due)return "current";const days=Math.floor((Date.now()-new Date(`${due}T00:00:00`).getTime())/86400000);if(days<=0)return "current";if(days<=30)return "1_30";if(days<=60)return "31_60";if(days<=90)return "61_90";return "90_plus";}

export default async function AgingPage(){
 const locale=await getLocale();const ar=locale==="ar";const{supabase,user,membership}=await getCurrentMembership();if(!user)redirect("/login");
 if(!membership)redirect("/onboarding");const orgId=membership.organization_id;
 const[{data:org},{data:arBalances},{data:apBalances},{data:sales},{data:purchases}]=await Promise.all([
  supabase.from("organizations").select("base_currency").eq("id",orgId).single(),
  supabase.from("sales_invoice_balance_v").select("invoice_id,invoice_no,customer_id,outstanding_amount").eq("organization_id",orgId).gt("outstanding_amount",0),
  supabase.from("purchase_invoice_balance_v").select("invoice_id,invoice_no,supplier_id,outstanding_amount").eq("organization_id",orgId).gt("outstanding_amount",0),
  supabase.from("sales_invoices").select("id,invoice_date,due_date,currency,contacts(display_name)").eq("organization_id",orgId),
  supabase.from("purchase_invoices").select("id,invoice_date,due_date,currency,contacts(display_name)").eq("organization_id",orgId)
 ]);
 const currency=org?.base_currency||"SAR";const money=(v:number)=>formatMoney(v,currency,locale);const salesMap=new Map(((sales||[]) as InvoiceMeta[]).map(x=>[x.id,x]));const purchaseMap=new Map(((purchases||[]) as InvoiceMeta[]).map(x=>[x.id,x]));
 const labels:{[k:string]:string}={current:ar?"غير مستحق":"Current", "1_30":ar?"1–30 يوم":"1–30 days","31_60":ar?"31–60 يوم":"31–60 days","61_90":ar?"61–90 يوم":"61–90 days","90_plus":ar?"أكثر من 90 يوم":"90+ days"};
 function render(title:string,rows:BalanceRow[],metaMap:Map<string,InvoiceMeta>,partyLabel:string){const totals={current:0,"1_30":0,"31_60":0,"61_90":0,"90_plus":0};rows.forEach(r=>totals[bucket(metaMap.get(r.invoice_id)?.due_date??null) as keyof typeof totals]+=Number(r.outstanding_amount||0));return <section className="panel tableWrap" style={{marginTop:18}}><div className="topline compact"><h2 style={{margin:0}}>{title}</h2><span className="badge">{money(Object.values(totals).reduce((a,b)=>a+b,0))}</span></div><div className="grid" style={{marginBottom:16}}>{Object.entries(totals).map(([k,v])=><div className="metric" key={k}><span className="muted">{labels[k]}</span><strong>{money(v)}</strong></div>)}</div><table className="table"><thead><tr><th>{ar?"الفاتورة":"Invoice"}</th><th>{partyLabel}</th><th>{ar?"التاريخ":"Date"}</th><th>{ar?"الاستحقاق":"Due"}</th><th>{ar?"الفئة":"Bucket"}</th><th>{ar?"المتبقي":"Outstanding"}</th></tr></thead><tbody>{rows.map(r=>{const m=metaMap.get(r.invoice_id);const c=Array.isArray(m?.contacts)?m?.contacts[0]:m?.contacts;const b=bucket(m?.due_date??null);return <tr key={r.invoice_id}><td>{r.invoice_no}</td><td>{c?.display_name||"—"}</td><td>{m?.invoice_date?formatDate(m.invoice_date,locale):"—"}</td><td>{m?.due_date?formatDate(m.due_date,locale):"—"}</td><td><span className="badge">{labels[b]}</span></td><td><strong>{money(Number(r.outstanding_amount||0))}</strong></td></tr>})}</tbody></table></section>}
 return <AppShell><div className="topline"><div><h1 style={{margin:0}}>{ar?"أعمار الذمم":"Receivables & payables aging"}</h1><div className="muted">{ar?"تحليل الذمم حسب تاريخ الاستحقاق":"Outstanding balances grouped by due date"}</div></div><span className="badge">{currency}</span></div>{render(ar?"أعمار الذمم المدينة":"Accounts receivable aging",(arBalances||[]) as BalanceRow[],salesMap,ar?"العميل":"Customer")}{render(ar?"أعمار الذمم الدائنة":"Accounts payable aging",(apBalances||[]) as BalanceRow[],purchaseMap,ar?"المورد":"Supplier")}</AppShell>;
}
