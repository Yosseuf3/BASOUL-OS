import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { ManualJournalForm, type ManualJournalLine } from "@/components/manual-journal-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { can } from "@/lib/accounting-capabilities";

export default async function ManualJournalDetailPage({params}:{params:Promise<{entryId:string}>}){
  const{entryId}=await params;
  const locale=await getLocale(),ar=locale==="ar";
  const{supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login");
  if(!membership||!appUserId)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:userRoles},{data:entry,error:entryError}]=await Promise.all([
    supabase.from("user_roles").select("roles(code)").eq("organization_id",organizationId).eq("user_id",appUserId),
    supabase.from("journal_entries").select("id,branch_id,entry_no,entry_date,reference,description,status,source_type").eq("organization_id",organizationId).eq("id",entryId).eq("source_type","manual_journal").maybeSingle()
  ]);
  if(entryError)throw entryError;
  if(!entry)notFound();
  const roleCodes=(userRoles||[]).flatMap((x:any)=>Array.isArray(x.roles)?x.roles.map((r:any)=>r.code):x.roles?.code?[x.roles.code]:[]).map(String);
  const canWrite=can(roleCodes,"journals.write");
  const[{data:accounts},{data:branches},{data:costCenters},{data:projects},{data:lines,error:linesError}]=await Promise.all([
    supabase.from("accounts").select("id,code,name_en,name_ar").eq("organization_id",organizationId).eq("is_active",true).eq("allow_manual_posting",true).eq("is_control_account",false).order("code"),
    supabase.from("branches").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("cost_centers").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("projects").select("id,code,name").eq("organization_id",organizationId).eq("is_active",true).order("code"),
    supabase.from("journal_lines").select("line_no,account_id,debit,credit,description,cost_center_id,project_id").eq("journal_entry_id",entryId).order("line_no")
  ]);
  if(linesError)throw linesError;
  const initialLines:ManualJournalLine[]=(lines||[]).map((l:any)=>({account_id:l.account_id,debit:Number(l.debit||0),credit:Number(l.credit||0),description:l.description||"",cost_center_id:l.cost_center_id||"",project_id:l.project_id||""}));
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · MANUAL JOURNAL</span><h1 style={{margin:0}}>{ar?`القيد رقم ${entry.entry_no||"—"}`:`Journal entry ${entry.entry_no||"—"}`}</h1><div className="muted">{ar?"المسودة قابلة للتعديل حتى الترحيل. بعد الترحيل يصبح القيد للقراءة فقط.":"Drafts remain editable until posting. Posted entries are read-only."}</div></div><div className="actions"><Link className="tableAction" href="/journals">{ar?"العودة للقيود":"Back to journals"}</Link>{entry.status==="posted"&&<Link className="tableAction" href={`/reports/ledger/${encodeURIComponent(entry.id)}`}>{ar?"فتح في الأستاذ":"Open in ledger"}</Link>}</div></div>
    {canWrite||entry.status==="posted"?<ManualJournalForm organizationId={organizationId} appUserId={appUserId} locale={locale} accounts={(accounts||[]) as any} branches={(branches||[]) as any} costCenters={(costCenters||[]) as any} projects={(projects||[]) as any} initialEntry={{id:entry.id,branch_id:entry.branch_id,entry_date:entry.entry_date,reference:entry.reference,description:entry.description,status:entry.status}} initialLines={initialLines}/>:<section className="panel" style={{marginTop:18}}><strong>{ar?"لا توجد صلاحية تعديل":"No edit permission"}</strong><div className="muted">{ar?"هذا القيد مسودة ويتطلب صلاحية محاسبية لفتحه وتعديله.":"This draft requires accounting permission to edit."}</div></section>}
  </AppShell>;
}
