import Link from "next/link";
import { redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ManualJournalForm } from "@/components/manual-journal-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatDate } from "@/lib/i18n";
import { can } from "@/lib/accounting-capabilities";

export default async function ManualJournalsPage(){
  const locale=await getLocale(),ar=locale==="ar";
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login");
  if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const{data:userRoles}=await supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId);
  const roleCodes=(userRoles||[]).flatMap((x:any)=>Array.isArray(x.roles)?x.roles.map((r:any)=>r.code):x.roles?.code?[x.roles.code]:[]).map(String);
  const canWrite=can(roleCodes,"journals.write");
  const[{data:accounts},{data:branches},{data:costCenters},{data:projects},{data:entries}]=await Promise.all([
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id",organizationId).eq("is_active",true).eq("allow_manual_posting",true).eq("is_control_account",false).order("code"),
    supabase.from("branches").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("cost_centers").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("projects").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("journal_entries").select("id,entry_no,entry_date,reference,description,status,created_at").eq("organization_id",organizationId).eq("source_type","manual_journal").order("created_at",{ascending:false}).limit(50)
  ]);
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · ACCOUNTING OPERATIONS</span><h1 style={{margin:0}}>{ar?"القيود اليومية اليدوية":"Manual journals"}</h1><div className="muted">{ar?"إنشاء مسودات متوازنة وترحيلها إلى دفتر الأستاذ مع حماية الفترات والحسابات.":"Create balanced drafts and post them to the ledger with period and account safeguards."}</div></div><span className="badge">v1.8 alpha</span></div>
    {canWrite?<ManualJournalForm organizationId={organizationId} appUserId={appUserId} locale={locale} accounts={(accounts||[]) as any} branches={(branches||[]) as any} costCenters={(costCenters||[]) as any} projects={(projects||[]) as any}/>:<section className="panel" style={{marginTop:18}}><strong>{ar?"وضع القراءة فقط":"Read-only access"}</strong><div className="muted">{ar?"عرض القيود متاح، لكن إنشاء القيود اليدوية يتطلب صلاحية محاسبية.":"You can review journals, but manual journal creation requires accounting permission."}</div></section>}
    <section className="panel tableWrap" style={{marginTop:18}}><div className="topline"><strong>{ar?"آخر القيود اليدوية":"Recent manual journals"}</strong><span className="badge">{entries?.length||0}</span></div><table className="table"><thead><tr><th>{ar?"رقم القيد":"Entry no."}</th><th>{ar?"التاريخ":"Date"}</th><th>{ar?"المرجع":"Reference"}</th><th>{ar?"البيان":"Description"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"التفاصيل":"Details"}</th></tr></thead><tbody>{(entries||[]).map((entry:any)=><tr key={entry.id}><td>{entry.entry_no||"—"}</td><td>{formatDate(entry.entry_date,locale)}</td><td>{entry.reference||"—"}</td><td>{entry.description||"—"}</td><td><span className="badge">{entry.status==="posted"?(ar?"مرحّل":"Posted"):(ar?"مسودة":"Draft")}</span></td><td><Link className="tableAction" href={`/journals/${encodeURIComponent(entry.id)}`}>{ar?"فتح":"Open"}</Link></td></tr>)}</tbody></table>{!entries?.length&&<div className="muted" style={{paddingTop:12}}>{ar?"لا توجد قيود يدوية بعد.":"No manual journals yet."}</div>}</section>
  </AppShell>;
}
