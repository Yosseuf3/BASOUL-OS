import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/i18n";
import { redirect } from "next/navigation";

const groups:[{key:string;ar:string;en:string;classes:string[]},...{key:string;ar:string;en:string;classes:string[]}[]]=[
  {key:"operating_expense",ar:"المصروفات التشغيلية",en:"Operating expenses",classes:["operating_expense"]},
  {key:"marketing_expense",ar:"المصروفات التسويقية",en:"Marketing expenses",classes:["marketing_expense"]},
];

export default async function ExpensesPage(){
  const locale=await getLocale(),ar=locale==="ar";
  const{supabase,user,membership}=await getCurrentMembership();
  if(!user)redirect("/login"); if(!membership)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:org},{data:accounts},{data:trial}]=await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id",organizationId).single(),
    supabase.from("accounts").select("id,code,name_en,name_ar,account_class,is_control_account,is_active").eq("organization_id",organizationId).eq("type","expense").order("code"),
    supabase.from("trial_balance_v").select("account_code,total_debit,total_credit").eq("organization_id",organizationId),
  ]);
  const currency=org?.base_currency||"SAR";
  const balanceMap=new Map((trial||[]).map((x:any)=>[x.account_code,Number(x.total_debit||0)-Number(x.total_credit||0)]));
  const money=(value:number)=>formatMoney(value,currency,locale);
  const rows=(accounts||[]).map((a:any)=>({...a,balance:balanceMap.get(a.code)||0}));
  const requested=rows.filter((a:any)=>["operating_expense","marketing_expense"].includes(String(a.account_class||"")));
  const total=requested.reduce((s:number,a:any)=>s+a.balance,0);
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · EXPENSE CONTROL</span><h1 style={{margin:0}}>{ar?"المصروفات":"Expenses"}</h1><div className="muted">{ar?"متابعة منفصلة للمصروفات التشغيلية والتسويقية من دفتر الأستاذ الفعلي.":"Separate monitoring of operating and marketing expenses from the live ledger."}</div></div><div style={{textAlign:ar?"left":"right"}}><span className="badge">{ar?"إجمالي المصروفات المعروضة":"Displayed expenses"}</span><div style={{fontSize:22,fontWeight:800,marginTop:8}}>{money(total)}</div></div></div>
    {groups.map(group=>{const groupRows=rows.filter((a:any)=>group.classes.includes(String(a.account_class||"")));const subtotal=groupRows.reduce((s:number,a:any)=>s+a.balance,0);return <section className="panel tableWrap" style={{marginTop:18}} key={group.key}><div className="topline compact"><div><h2 style={{margin:0}}>{ar?group.ar:group.en}</h2><div className="muted">{groupRows.length} {ar?"حساب":"accounts"}</div></div><strong>{money(subtotal)}</strong></div><table className="table"><thead><tr><th>{ar?"الكود":"Code"}</th><th>{ar?"حساب المصروف":"Expense account"}</th><th>{ar?"النوع":"Type"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"المصروف الفعلي":"Actual expense"}</th></tr></thead><tbody>{groupRows.length?groupRows.map((a:any)=><tr key={a.id}><td><code>{a.code}</code></td><td><strong>{ar?(a.name_ar||a.name_en):a.name_en}</strong></td><td><span className="badge">{a.is_control_account?(ar?"تجميعي":"Control"):(ar?"ترحيل":"Posting")}</span></td><td>{a.is_active?(ar?"نشط":"Active"):(ar?"غير نشط":"Inactive")}</td><td><strong>{money(a.balance)}</strong></td></tr>):<tr><td colSpan={5} className="muted">{ar?"لا توجد حسابات ضمن هذه الفئة بعد.":"No accounts in this category yet."}</td></tr>}</tbody></table></section>})}
  </AppShell>;
}
