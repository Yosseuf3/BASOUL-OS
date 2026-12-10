import { AppShell } from "@/components/app-shell";
import { AccountForm } from "@/components/account-form";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { op } from "@/lib/operational-i18n";
import { can } from "@/lib/accounting-capabilities";
import { accountClassLabel, inferAccountClass, type AccountClass } from "@/lib/account-taxonomy";
import { redirect } from "next/navigation";
import "./accounts.css";

type AccountType="asset"|"liability"|"equity"|"revenue"|"expense";
type AccountRow={id:string;code:string;name_en:string;name_ar:string|null;type:AccountType;normal_balance:string;is_active:boolean;is_control_account:boolean;account_class:AccountClass|null;parent_account_id:string|null};
type Group={labelEn:string;labelAr:string;classes:AccountClass[]};
type Section={type:AccountType;labelEn:string;labelAr:string;noteEn:string;noteAr:string;groups:Group[]};

const sections:Section[]=[
  {type:"asset",labelEn:"Assets",labelAr:"الأصول",noteEn:"Debit-nature resources controlled through fixed and current asset groups.",noteAr:"موارد بطبيعة مدينة ضمن مجموعات الأصول الثابتة والمتداولة.",groups:[
    {labelEn:"Fixed assets",labelAr:"الأصول الثابتة",classes:["fixed_assets"]},
    {labelEn:"Current assets",labelAr:"الأصول المتداولة",classes:["cash","banks","receivables","current_assets"]},
  ]},
  {type:"liability",labelEn:"Liabilities",labelAr:"الالتزامات",noteEn:"Credit-nature supplier, payable and other obligations.",noteAr:"التزامات الموردين والذمم الدائنة والالتزامات الأخرى بطبيعة دائنة.",groups:[{labelEn:"Liabilities",labelAr:"الالتزامات",classes:["payables","liabilities"]}]},
  {type:"equity",labelEn:"Equity",labelAr:"حقوق الملكية",noteEn:"Capital, partners current accounts, reserves and other equity.",noteAr:"رأس المال وجاري الشركاء والاحتياطي وباقي حقوق الملكية.",groups:[{labelEn:"Equity",labelAr:"حقوق الملكية",classes:["capital","partner_current","reserves","other_equity"]}]},
  {type:"revenue",labelEn:"Revenue",labelAr:"الإيرادات",noteEn:"Credit-nature income accounts.",noteAr:"حسابات الإيرادات بطبيعة دائنة.",groups:[{labelEn:"Revenue",labelAr:"الإيرادات",classes:["revenue"]}]},
  {type:"expense",labelEn:"Expenses",labelAr:"المصروفات",noteEn:"Debit-nature operating, administrative, marketing and other expenses.",noteAr:"مصروفات تشغيلية وعمومية وإدارية وتسويق ومصروفات أخرى بطبيعة مدينة.",groups:[{labelEn:"Expenses",labelAr:"المصروفات",classes:["operating_expense","admin_expense","marketing_expense","other_expense"]}]},
];

export default async function AccountsPage(){
  const locale=await getLocale(),t=op(locale),ar=locale==="ar";
  const {supabase,user,appUserId,membership}=await getCurrentMembership();
  if(!user)redirect("/login");
  if(!membership||!appUserId)redirect("/onboarding");

  const[{data:accounts,error:accountsError},{data:roleRows}]=await Promise.all([
    supabase.from("accounts").select("id,code,name_en,name_ar,type,normal_balance,is_active,is_control_account,account_class,parent_account_id").eq("organization_id",membership.organization_id).order("code"),
    supabase.from("user_roles").select("roles(code)").eq("organization_id",membership.organization_id).eq("user_id",appUserId),
  ]);
  if(accountsError)throw new Error(`Unable to load chart of accounts: ${accountsError.message}`);
  const roleCodes=(roleRows||[]).flatMap(row=>{const roles=row.roles as {code?:string}|{code?:string}[]|null;if(!roles)return[];return Array.isArray(roles)?roles.map(r=>r.code).filter(Boolean):[roles.code].filter(Boolean)}).map(String);
  const rows=((accounts||[]) as AccountRow[]).map(a=>({...a,account_class:a.account_class||inferAccountClass(a)}));
  const parentMap=new Map<string,AccountRow[]>();for(const a of rows){if(a.parent_account_id){const list=parentMap.get(a.parent_account_id)||[];list.push(a);parentMap.set(a.parent_account_id,list)}}
  const balanceLabel:Record<string,string>={debit:t.account.debit,credit:t.account.credit};
  const accountName=(a:AccountRow)=>ar?(a.name_ar||a.name_en):a.name_en;
  const renderAccount=(a:AccountRow,depth=0,path=new Set<string>()):React.ReactNode=>{
    if(path.has(a.id))return null;
    const nextPath=new Set(path);nextPath.add(a.id);
    const children=(parentMap.get(a.id)||[]).sort((x,y)=>x.code.localeCompare(y.code));
    return <div key={a.id} className={depth?"coaChildren":""} style={{marginInlineStart:`${Math.min(depth,6)*18}px`}}>
      <div className="coaRow"><code>{a.code}</code><div className="coaName"><strong>{accountName(a)}</strong>{!ar&&a.name_ar?<div className="muted" dir="rtl">{a.name_ar}</div>:null}</div><span className="coaClass">{accountClassLabel(a.account_class!,ar)}</span><strong className="coaNature">{balanceLabel[a.normal_balance]||a.normal_balance}</strong><span className="coaMeta coaState"><span className="badge">{a.is_control_account?(ar?"تجميعي":"Group"):(ar?"ترحيل":"Posting")}</span><span className="badge">{a.is_active?t.common.active:t.common.inactive}</span></span></div>
      {children.map(c=>renderAccount(c,depth+1,nextPath))}
    </div>;
  };

  return <AppShell>
    <div className="topline"><div><span className="eyebrow">BASOUL · CHART OF ACCOUNTS</span><h1 style={{margin:0}}>{ar?"دليل الحسابات":"Chart of accounts"}</h1><div className="muted">{ar?"هيكل محاسبي هرمي فعلي يحافظ على الحسابات والقيود التاريخية.":"A persisted ledger hierarchy that preserves existing accounts and historical postings."}</div></div><span className="badge">{rows.length} {t.account.count}</span></div>
    {can(roleCodes,"accounts.write")?<AccountForm organizationId={membership.organization_id} locale={locale} accounts={rows}/>:<div className="message">{t.common.readOnly}</div>}
    {sections.map(section=><section className="panel coaSection" key={section.type}><div className="coaSectionHead"><h2 style={{margin:0}}>{ar?section.labelAr:section.labelEn}</h2><div className="muted" style={{marginTop:6}}>{ar?section.noteAr:section.noteEn}</div></div>{section.groups.map(group=>{
      const groupRows=rows.filter(a=>group.classes.includes(a.account_class!));
      const roots=groupRows.filter(a=>!a.parent_account_id||!rows.some(p=>p.id===a.parent_account_id));
      return <div className="coaGroup" key={group.labelEn}><div className="topline compact"><div><h3 style={{margin:0}}>{ar?group.labelAr:group.labelEn}</h3><div className="muted">{section.type==="asset"||section.type==="expense"?(ar?"الطبيعة: مدينة":"Normal balance: Debit"):(ar?"الطبيعة: دائنة":"Normal balance: Credit")}</div></div><span className="badge">{groupRows.length}</span></div>{roots.length?<div className="coaTable"><div className="coaHeader"><span>{t.common.code}</span><span>{t.account.account}</span><span>{ar?"التصنيف":"Class"}</span><span>{t.account.normalBalance}</span><span>{t.common.status}</span></div>{roots.sort((a,b)=>a.code.localeCompare(b.code)).map(a=>renderAccount(a))}</div>:<div className="muted coaEmpty">{ar?"لا توجد حسابات في هذه المجموعة بعد.":"No accounts in this group yet."}</div>}</div>})}</section>)}
  </AppShell>;
}
