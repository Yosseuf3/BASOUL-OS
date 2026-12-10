import { AppShell } from "@/components/app-shell";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { formatMoney } from "@/lib/i18n";
import { redirect } from "next/navigation";

type Row={id:string;code:string;name_en:string;name_ar:string|null;account_class:string|null;type:string;is_control_account:boolean;is_active:boolean;balance:number};
type Group={key:string;ar:string;en:string;classes:string[];type:"asset"|"liability"|"equity"};

const assetGroups:Group[]=[
  {key:"fixed_assets",ar:"الأصول الثابتة",en:"Fixed assets",classes:["fixed_assets"],type:"asset"},
  {key:"banks",ar:"البنوك",en:"Banks",classes:["banks"],type:"asset"},
  {key:"cash",ar:"النقدية والصناديق",en:"Cash",classes:["cash"],type:"asset"},
  {key:"receivables",ar:"الذمم المدينة",en:"Receivables",classes:["receivables"],type:"asset"},
  {key:"current_assets",ar:"أصول متداولة أخرى",en:"Other current assets",classes:["current_assets"],type:"asset"},
];
const liabilityGroups:Group[]=[
  {key:"payables",ar:"الموردون والذمم الدائنة",en:"Suppliers and payables",classes:["payables"],type:"liability"},
  {key:"liabilities",ar:"التزامات أخرى",en:"Other liabilities",classes:["liabilities"],type:"liability"},
];
const equityGroups:Group[]=[
  {key:"capital",ar:"رأس المال",en:"Capital",classes:["capital"],type:"equity"},
  {key:"partner_current",ar:"جاري الشركاء",en:"Partners current accounts",classes:["partner_current"],type:"equity"},
  {key:"reserves",ar:"الاحتياطيات",en:"Reserves",classes:["reserves"],type:"equity"},
  {key:"other_equity",ar:"حقوق ملكية أخرى",en:"Other equity",classes:["other_equity"],type:"equity"},
];

export default async function FinancialPositionPage(){
  const locale=await getLocale(),ar=locale==="ar";
  const{supabase,user,membership}=await getCurrentMembership();
  if(!user)redirect("/login"); if(!membership)redirect("/onboarding");
  const organizationId=membership.organization_id;
  const[{data:org},{data:accounts},{data:trial}]=await Promise.all([
    supabase.from("organizations").select("base_currency").eq("id",organizationId).single(),
    supabase.from("accounts").select("id,code,name_en,name_ar,account_class,type,is_control_account,is_active").eq("organization_id",organizationId).in("type",["asset","liability","equity","revenue","expense"]).order("code"),
    supabase.from("trial_balance_v").select("account_code,total_debit,total_credit").eq("organization_id",organizationId),
  ]);
  const currency=org?.base_currency||"SAR";
  const trialMap=new Map((trial||[]).map((x:any)=>[x.account_code,{debit:Number(x.total_debit||0),credit:Number(x.total_credit||0)}]));
  const rows:Row[]=(accounts||[]).map((a:any)=>{const t=trialMap.get(a.code)||{debit:0,credit:0};let balance=0;if(a.type==="asset"||a.type==="expense")balance=t.debit-t.credit;else balance=t.credit-t.debit;return {...a,balance};});
  const money=(value:number)=>formatMoney(value,currency,locale);
  const totalOf=(type:string)=>rows.filter(x=>x.type===type).reduce((s,x)=>s+x.balance,0);
  const totalAssets=totalOf("asset");
  const totalLiabilities=totalOf("liability");
  const postedEquity=totalOf("equity");
  const currentPeriodResult=totalOf("revenue")-totalOf("expense");
  const totalEquity=postedEquity+currentPeriodResult;
  const rhs=totalLiabilities+totalEquity;
  const difference=totalAssets-rhs;
  const renderGroup=(group:Group)=>{const groupRows=rows.filter(a=>a.type===group.type&&group.classes.includes(String(a.account_class||"")));const subtotal=groupRows.reduce((s,a)=>s+a.balance,0);return <section className="panel tableWrap" style={{marginTop:18}} key={group.key}><div className="topline compact"><div><h2 style={{margin:0}}>{ar?group.ar:group.en}</h2><div className="muted">{groupRows.length} {ar?"حساب":"accounts"}</div></div><strong>{money(subtotal)}</strong></div><table className="table"><thead><tr><th>{ar?"الكود":"Code"}</th><th>{ar?"الحساب":"Account"}</th><th>{ar?"النوع":"Type"}</th><th>{ar?"الحالة":"Status"}</th><th>{ar?"الرصيد":"Balance"}</th></tr></thead><tbody>{groupRows.length?groupRows.map(a=><tr key={a.id}><td><code>{a.code}</code></td><td><strong>{ar?(a.name_ar||a.name_en):a.name_en}</strong></td><td><span className="badge">{a.is_control_account?(ar?"تجميعي":"Control"):(ar?"ترحيل":"Posting")}</span></td><td>{a.is_active?(ar?"نشط":"Active"):(ar?"غير نشط":"Inactive")}</td><td><strong>{money(a.balance)}</strong></td></tr>):<tr><td colSpan={5} className="muted">{ar?"لا توجد حسابات ضمن هذه الفئة بعد.":"No accounts in this category yet."}</td></tr>}</tbody></table></section>};
  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · FINANCIAL POSITION</span><h1 style={{margin:0}}>{ar?"قائمة المركز المالي":"Statement of financial position"}</h1><div className="muted">{ar?"صورة لحظية لأصول المنشأة والتزاماتها وحقوق ملكيتها اعتمادًا على الأرصدة الفعلية في دفتر الأستاذ.":"A point-in-time view of assets, liabilities and equity from the live general ledger."}</div></div></div>
    <section className="panel" style={{marginTop:18}}><div className="formGrid"><div><div className="muted">{ar?"إجمالي الأصول":"Total assets"}</div><strong style={{fontSize:22}}>{money(totalAssets)}</strong></div><div><div className="muted">{ar?"إجمالي الالتزامات":"Total liabilities"}</div><strong style={{fontSize:22}}>{money(totalLiabilities)}</strong></div><div><div className="muted">{ar?"حقوق الملكية بعد نتيجة الفترة":"Equity incl. current result"}</div><strong style={{fontSize:22}}>{money(totalEquity)}</strong></div><div><div className="muted">{ar?"الالتزامات + حقوق الملكية":"Liabilities + equity"}</div><strong style={{fontSize:22}}>{money(rhs)}</strong></div></div><div className="message" style={{marginTop:14}}>{Math.abs(difference)<0.005?(ar?"المعادلة المحاسبية متوازنة: الأصول = الالتزامات + حقوق الملكية":"Accounting equation balanced: Assets = Liabilities + Equity"):(ar?`فرق المعادلة المحاسبية: ${money(difference)}`:`Accounting equation difference: ${money(difference)}`)}</div></section>
    <div className="topline compact" style={{marginTop:24}}><h2 style={{margin:0}}>{ar?"الأصول":"Assets"}</h2><strong>{money(totalAssets)}</strong></div>
    {assetGroups.map(renderGroup)}
    <div className="topline compact" style={{marginTop:28}}><h2 style={{margin:0}}>{ar?"الالتزامات":"Liabilities"}</h2><strong>{money(totalLiabilities)}</strong></div>
    {liabilityGroups.map(renderGroup)}
    <div className="topline compact" style={{marginTop:28}}><h2 style={{margin:0}}>{ar?"حقوق الملكية":"Equity"}</h2><strong>{money(totalEquity)}</strong></div>
    {equityGroups.map(renderGroup)}
    <section className="panel" style={{marginTop:18}}><div className="topline compact"><div><h2 style={{margin:0}}>{ar?"نتيجة الفترة الحالية":"Current period result"}</h2><div className="muted">{ar?"الإيرادات مطروحًا منها المصروفات قبل قيد الإقفال السنوي.":"Revenue less expenses before the year-end closing entry."}</div></div><strong>{money(currentPeriodResult)}</strong></div></section>
  </AppShell>;
}
