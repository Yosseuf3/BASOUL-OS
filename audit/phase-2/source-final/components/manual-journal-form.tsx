"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";

type Account={id:string;code:string;name_en:string;name_ar:string|null};
type Branch={id:string;code:string;name:string};
type Dim={id:string;code?:string|null;name:string};
export type ManualJournalLine={account_id:string;debit:number;credit:number;description:string;cost_center_id:string;project_id:string};

type InitialEntry={id:string;branch_id:string;entry_date:string;reference:string|null;description:string|null;status:string}|null;

const blankLine=(accountId=""):ManualJournalLine=>({account_id:accountId,debit:0,credit:0,description:"",cost_center_id:"",project_id:""});

export function ManualJournalForm({organizationId,appUserId,locale,accounts,branches,costCenters,projects,initialEntry,initialLines}:{organizationId:string;appUserId:string;locale:Locale;accounts:Account[];branches:Branch[];costCenters:Dim[];projects:Dim[];initialEntry?:InitialEntry;initialLines?:ManualJournalLine[]}){
  const ar=locale==="ar",router=useRouter();
  const firstAccount=accounts[0]?.id||"";
  const [entryId,setEntryId]=useState(initialEntry?.id||"");
  const [branchId,setBranchId]=useState(initialEntry?.branch_id||branches[0]?.id||"");
  const [entryDate,setEntryDate]=useState(initialEntry?.entry_date||new Date().toISOString().slice(0,10));
  const [reference,setReference]=useState(initialEntry?.reference||"");
  const [description,setDescription]=useState(initialEntry?.description||"");
  const [lines,setLines]=useState<ManualJournalLine[]>(initialLines?.length?initialLines:[blankLine(firstAccount),blankLine(firstAccount)]);
  const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
  const [dirty,setDirty]=useState(!initialEntry);
  const posted=initialEntry?.status==="posted";
  const debitTotal=useMemo(()=>lines.reduce((s,l)=>s+(Number(l.debit)||0),0),[lines]);
  const creditTotal=useMemo(()=>lines.reduce((s,l)=>s+(Number(l.credit)||0),0),[lines]);
  const difference=debitTotal-creditTotal;
  const balanced=debitTotal>0&&creditTotal>0&&Math.abs(difference)<0.005;
  const accountLabel=(a:Account)=>`${a.code} — ${ar?(a.name_ar||a.name_en):a.name_en}`;
  const dimLabel=(x:Dim)=>`${x.code?`${x.code} — `:""}${x.name}`;
  const touch=()=>{setDirty(true);setMessage("");};
  function patchLine(index:number,patch:Partial<ManualJournalLine>){setLines(v=>v.map((l,i)=>i===index?{...l,...patch}:l));touch();}
  function addLine(){setLines(v=>[...v,blankLine(firstAccount)]);touch();}
  function removeLine(index:number){if(lines.length<=2)return;setLines(v=>v.filter((_,i)=>i!==index));touch();}
  function normalizeLines(){return lines.map(l=>({account_id:l.account_id,debit:Number(l.debit)||0,credit:Number(l.credit)||0,description:l.description.trim()||null,cost_center_id:l.cost_center_id||null,project_id:l.project_id||null}));}
  function validate(){
    if(!branchId||!entryDate)return ar?"اختر الفرع والتاريخ.":"Select branch and date.";
    if(lines.length<2)return ar?"القيد يحتاج إلى بندين على الأقل.":"At least two journal lines are required.";
    for(const [i,l] of lines.entries()){
      if(!l.account_id)return ar?`اختر الحساب في البند ${i+1}.`:`Select an account on line ${i+1}.`;
      const d=Number(l.debit)||0,c=Number(l.credit)||0;
      if(d<0||c<0||(d===0&&c===0)||(d>0&&c>0))return ar?`البند ${i+1} يجب أن يحتوي مدينًا أو دائنًا فقط.`:`Line ${i+1} must contain debit or credit, but not both.`;
    }
    if(!balanced)return ar?`القيد غير متوازن. الفرق ${difference.toFixed(2)}.`:`Journal is not balanced. Difference ${difference.toFixed(2)}.`;
    return "";
  }
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(posted)return;
    const problem=validate();if(problem){setMessage(problem);return;}
    setBusy(true);setMessage("");
    const supabase=createClient();
    const {data,error}=await supabase.rpc("save_manual_journal_draft",{p_entry_id:entryId||null,p_organization_id:organizationId,p_branch_id:branchId,p_entry_date:entryDate,p_reference:reference.trim()||null,p_description:description.trim()||null,p_lines:normalizeLines(),p_user_id:appUserId});
    if(error){setMessage(error.message);setBusy(false);return;}
    const id=String(data||entryId);setEntryId(id);setDirty(false);setMessage(ar?"تم حفظ مسودة القيد.":"Journal draft saved.");setBusy(false);
    if(!initialEntry&&id)router.replace(`/journals/${encodeURIComponent(id)}`);else router.refresh();
  }
  async function post(){
    if(!entryId||dirty||posted)return;
    setBusy(true);setMessage("");const supabase=createClient();
    const{error}=await supabase.rpc("post_manual_journal",{p_entry_id:entryId,p_user_id:appUserId});
    if(error)setMessage(error.message);else{setMessage(ar?"تم ترحيل القيد إلى دفتر الأستاذ.":"Journal posted to the ledger.");router.refresh();}
    setBusy(false);
  }
  const money=(n:number)=>new Intl.NumberFormat(ar?"ar-SA":"en-SA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
  return <form className="panel stack" onSubmit={save} style={{marginTop:18}}>
    <div className="topline"><div><span className="eyebrow">BASOUL · MANUAL JOURNAL</span><h2 style={{margin:"6px 0"}}>{entryId?(ar?"تحرير قيد يومية":"Edit journal entry"):(ar?"قيد يومية جديد":"New journal entry")}</h2><div className="muted">{ar?"مسودة متوازنة أولًا، ثم ترحيل غير قابل للتعديل المباشر.":"Save a balanced draft first, then post it as an immutable ledger entry."}</div></div>{posted&&<span className="badge">{ar?"مرحّل":"Posted"}</span>}</div>
    <div className="formGrid">
      <label className="field"><span>{ar?"الفرع":"Branch"}</span><select value={branchId} disabled={posted} onChange={e=>{setBranchId(e.target.value);touch();}} required>{branches.map(b=><option key={b.id} value={b.id}>{b.code} — {b.name}</option>)}</select></label>
      <label className="field"><span>{ar?"تاريخ القيد":"Journal date"}</span><input type="date" value={entryDate} disabled={posted} onChange={e=>{setEntryDate(e.target.value);touch();}} required/></label>
      <label className="field"><span>{ar?"المرجع":"Reference"}</span><input value={reference} disabled={posted} onChange={e=>{setReference(e.target.value);touch();}} placeholder={ar?"مرجع اختياري":"Optional reference"}/></label>
      <label className="field"><span>{ar?"البيان العام":"Description"}</span><input value={description} disabled={posted} onChange={e=>{setDescription(e.target.value);touch();}} placeholder={ar?"وصف القيد":"Journal description"}/></label>
    </div>
    <div className="stack"><div className="topline"><strong>{ar?"بنود القيد":"Journal lines"}</strong>{!posted&&<button type="button" className="tableAction" onClick={addLine}>{ar?"+ إضافة بند":"+ Add line"}</button>}</div>
      {lines.map((l,i)=><div className="panel" style={{padding:14}} key={i}><div className="formGrid">
        <label className="field"><span>{ar?"الحساب":"Account"}</span><select value={l.account_id} disabled={posted} onChange={e=>patchLine(i,{account_id:e.target.value})}>{accounts.map(a=><option key={a.id} value={a.id}>{accountLabel(a)}</option>)}</select></label>
        <label className="field"><span>{ar?"مدين":"Debit"}</span><input type="number" min="0" step="0.01" inputMode="decimal" value={l.debit||""} disabled={posted} onChange={e=>patchLine(i,{debit:Number(e.target.value),...(Number(e.target.value)>0?{credit:0}:{})})}/></label>
        <label className="field"><span>{ar?"دائن":"Credit"}</span><input type="number" min="0" step="0.01" inputMode="decimal" value={l.credit||""} disabled={posted} onChange={e=>patchLine(i,{credit:Number(e.target.value),...(Number(e.target.value)>0?{debit:0}:{})})}/></label>
        <label className="field"><span>{ar?"بيان البند":"Line description"}</span><input value={l.description} disabled={posted} onChange={e=>patchLine(i,{description:e.target.value})}/></label>
        <label className="field"><span>{ar?"مركز التكلفة":"Cost center"}</span><select value={l.cost_center_id} disabled={posted} onChange={e=>patchLine(i,{cost_center_id:e.target.value})}><option value="">—</option>{costCenters.map(x=><option key={x.id} value={x.id}>{dimLabel(x)}</option>)}</select></label>
        <label className="field"><span>{ar?"المشروع":"Project"}</span><select value={l.project_id} disabled={posted} onChange={e=>patchLine(i,{project_id:e.target.value})}><option value="">—</option>{projects.map(x=><option key={x.id} value={x.id}>{dimLabel(x)}</option>)}</select></label>
        {!posted&&<div className="field"><span>&nbsp;</span><button type="button" className="tableAction" disabled={lines.length<=2} onClick={()=>removeLine(i)}>{ar?"حذف":"Remove"}</button></div>}
      </div></div>)}
    </div>
    <div className="invoiceTotals"><span>{ar?"إجمالي المدين":"Total debit"}<strong>{money(debitTotal)}</strong></span><span>{ar?"إجمالي الدائن":"Total credit"}<strong>{money(creditTotal)}</strong></span><span>{ar?"الفرق":"Difference"}<strong>{money(difference)}</strong></span><span>{ar?"الحالة":"Balance"}<strong>{balanced?(ar?"متوازن":"Balanced"):(ar?"غير متوازن":"Out of balance")}</strong></span></div>
    {message&&<div className="message">{message}</div>}
    {!posted&&<div className="actions"><button className="button" disabled={busy||!accounts.length||!branches.length}>{busy?(ar?"جارٍ الحفظ...":"Saving..."):(ar?"حفظ المسودة":"Save draft")}</button>{entryId&&<button type="button" className="tableAction" disabled={busy||dirty||!balanced} onClick={post}>{dirty?(ar?"احفظ التعديلات أولًا":"Save changes first"):(ar?"ترحيل القيد":"Post journal")}</button>}</div>}
  </form>;
}
