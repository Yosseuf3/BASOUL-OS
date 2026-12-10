"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";

type Account={id:string;code:string;name_en:string;name_ar:string|null;account_class:string|null;type:string};
type Dim={id:string;code?:string;name:string};
type Line={account_id:string;amount:number;description:string;cost_center_id:string;project_id:string};

const blankLine=(accountId=""):Line=>({account_id:accountId,amount:0,description:"",cost_center_id:"",project_id:""});

export function GeneralDisbursementForm({organizationId,branchId,appUserId,locale,cashAccounts,postingAccounts,costCenters,projects}:{organizationId:string;branchId:string|null;appUserId:string;locale:Locale;cashAccounts:Account[];postingAccounts:Account[];costCenters:Dim[];projects:Dim[]}){
 const ar=locale==="ar",router=useRouter();
 const [busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [lines,setLines]=useState<Line[]>([blankLine(postingAccounts[0]?.id||"")]);
 const total=useMemo(()=>lines.reduce((s,l)=>s+(Number(l.amount)||0),0),[lines]);
 const label=(a:Account)=>`${a.code} — ${ar?(a.name_ar||a.name_en):a.name_en}`;
 function setLine(index:number,patch:Partial<Line>){setLines(v=>v.map((l,i)=>i===index?{...l,...patch}:l));}
 function removeLine(index:number){setLines(v=>v.length===1?v:v.filter((_,i)=>i!==index));}
 async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");const f=new FormData(e.currentTarget);const payload=lines.map(l=>({account_id:l.account_id,amount:Number(l.amount),description:l.description||null,cost_center_id:l.cost_center_id||null,project_id:l.project_id||null}));
  if(!payload.length||payload.some(l=>!l.account_id||!l.amount||l.amount<=0)){setMessage(ar?"أكمل بنود الصرف بمبالغ صحيحة.":"Complete all posting lines with positive amounts.");setBusy(false);return;}
  const supabase=createClient();const{error}=await supabase.rpc("create_general_disbursement_authenticated",{
   p_organization_id:organizationId,p_branch_id:branchId,p_payment_no:String(f.get("paymentNo")||"").trim(),p_payment_date:String(f.get("paymentDate")||""),p_bank_account_id:String(f.get("bankAccountId")||""),p_purpose:String(f.get("purpose")||"operating"),p_beneficiary_name:String(f.get("beneficiaryName")||"").trim()||null,p_reference:String(f.get("reference")||"").trim()||null,p_lines:payload
  });
  if(error)setMessage(error.message);else{setMessage(ar?"تم ترحيل سند الصرف بنجاح.":"Disbursement voucher posted successfully.");setLines([blankLine(postingAccounts[0]?.id||"")]);e.currentTarget.reset();router.refresh();}setBusy(false);
 }
 return <form className="panel stack" onSubmit={submit} style={{marginTop:18}}>
  <div><span className="eyebrow">BASOUL · GENERAL DISBURSEMENT</span><h2 style={{margin:"6px 0"}}>{ar?"سند صرف عام":"General disbursement voucher"}</h2><div className="muted">{ar?"للتشغيل والرواتب والتسويق والمصروفات الأخرى. يرحّل القيد مباشرة إلى دفتر الأستاذ.":"For operating, payroll, marketing and other business expenditure with direct ledger posting."}</div></div>
  <div className="formGrid">
   <label className="field"><span>{ar?"رقم السند":"Voucher no."}</span><input name="paymentNo" placeholder="DIS-001" required/></label>
   <label className="field"><span>{ar?"التاريخ":"Date"}</span><input name="paymentDate" type="date" required/></label>
   <label className="field"><span>{ar?"نوع الصرف":"Purpose"}</span><select name="purpose" defaultValue="operating"><option value="operating">{ar?"تشغيلي":"Operating"}</option><option value="payroll">{ar?"رواتب وأجور":"Payroll"}</option><option value="marketing">{ar?"تسويق":"Marketing"}</option><option value="other">{ar?"مصروف آخر":"Other"}</option></select></label>
   <label className="field"><span>{ar?"المستفيد":"Beneficiary"}</span><input name="beneficiaryName" placeholder={ar?"اسم الموظف / الجهة":"Employee / beneficiary"}/></label>
   <label className="field"><span>{ar?"البنك / الصندوق":"Bank / cash"}</span><select name="bankAccountId" required>{cashAccounts.map(a=><option key={a.id} value={a.id}>{label(a)}</option>)}</select></label>
   <label className="field"><span>{ar?"المرجع":"Reference"}</span><input name="reference" placeholder={ar?"تحويل / شيك / مستند":"Transfer / cheque / document"}/></label>
  </div>
  <div className="stack"><div className="topline"><strong>{ar?"بنود الصرف":"Posting lines"}</strong><button type="button" className="tableAction" onClick={()=>setLines(v=>[...v,blankLine(postingAccounts[0]?.id||"")])}>{ar?"+ إضافة بند":"+ Add line"}</button></div>
   {lines.map((l,i)=><div key={i} className="panel" style={{padding:14}}><div className="formGrid">
    <label className="field"><span>{ar?"الحساب المدين":"Debit account"}</span><select value={l.account_id} onChange={e=>setLine(i,{account_id:e.target.value})} required>{postingAccounts.map(a=><option key={a.id} value={a.id}>{label(a)}</option>)}</select></label>
    <label className="field"><span>{ar?"المبلغ":"Amount"}</span><input type="number" min="0.01" step="0.01" inputMode="decimal" value={l.amount||""} onChange={e=>setLine(i,{amount:Number(e.target.value)})} required/></label>
    <label className="field"><span>{ar?"البيان":"Description"}</span><input value={l.description} onChange={e=>setLine(i,{description:e.target.value})}/></label>
    <label className="field"><span>{ar?"مركز التكلفة":"Cost center"}</span><select value={l.cost_center_id} onChange={e=>setLine(i,{cost_center_id:e.target.value})}><option value="">—</option>{costCenters.map(x=><option key={x.id} value={x.id}>{x.code?`${x.code} — `:""}{x.name}</option>)}</select></label>
    <label className="field"><span>{ar?"المشروع":"Project"}</span><select value={l.project_id} onChange={e=>setLine(i,{project_id:e.target.value})}><option value="">—</option>{projects.map(x=><option key={x.id} value={x.id}>{x.code?`${x.code} — `:""}{x.name}</option>)}</select></label>
    <div className="field"><span>&nbsp;</span><button type="button" className="tableAction" onClick={()=>removeLine(i)}>{ar?"حذف البند":"Remove"}</button></div>
   </div></div>)}
  </div>
  <div className="invoiceTotals"><span>{ar?"إجمالي سند الصرف":"Voucher total"}<strong>{new Intl.NumberFormat(ar?"ar-SA":"en-SA",{minimumFractionDigits:2,maximumFractionDigits:2}).format(total)}</strong></span></div>
  {message&&<div className="message">{message}</div>}
  <button className="button" disabled={busy||!cashAccounts.length||!postingAccounts.length}>{busy?(ar?"جارٍ الترحيل...":"Posting..."):(ar?"إنشاء وترحيل سند الصرف":"Create & post voucher")}</button>
 </form>;
}
