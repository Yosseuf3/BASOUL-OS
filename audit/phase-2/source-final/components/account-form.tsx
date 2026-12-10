"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";
import { op } from "@/lib/operational-i18n";
import { ACCOUNT_CLASS_ORDER, ACCOUNT_CLASS_TYPE, accountClassLabel, type AccountClass } from "@/lib/account-taxonomy";

type AccountType = "asset" | "liability" | "equity" | "revenue" | "expense";
type NormalBalance = "debit" | "credit";
type ParentAccount={id:string;code:string;name_en:string;name_ar:string|null;type:AccountType;account_class:AccountClass|null;is_active:boolean;is_control_account:boolean};
const defaultBalance:Record<AccountType,NormalBalance>={asset:"debit",liability:"credit",equity:"credit",revenue:"credit",expense:"debit"};

export function AccountForm({organizationId,locale,accounts}:{organizationId:string;locale:Locale;accounts:ParentAccount[]}){
  const t=op(locale),ar=locale==="ar",router=useRouter();
  const[accountClass,setAccountClass]=useState<AccountClass>("cash");
  const[parentId,setParentId]=useState("");
  const[behavior,setBehavior]=useState<"posting"|"group">("posting");
  const[message,setMessage]=useState("");
  const[busy,setBusy]=useState(false);
  const type=ACCOUNT_CLASS_TYPE[accountClass] as AccountType;
  const normalBalance=useMemo(()=>defaultBalance[type],[type]);
  const parents=accounts.filter(a=>a.is_active&&a.is_control_account&&a.type===type&&a.account_class===accountClass);
  const balanceLabel:Record<NormalBalance,string>={debit:t.account.debit,credit:t.account.credit};

  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();setBusy(true);setMessage("");
    const form=event.currentTarget,data=new FormData(form),supabase=createClient(),isGroup=behavior==="group";
    const{error}=await supabase.from("accounts").insert({
      organization_id:organizationId,
      code:String(data.get("code")||"").trim(),
      name_en:String(data.get("nameEn")||"").trim(),
      name_ar:String(data.get("nameAr")||"").trim()||null,
      type,normal_balance:normalBalance,is_active:true,
      is_control_account:isGroup,allow_manual_posting:!isGroup,
      account_class:accountClass,parent_account_id:parentId||null,
    });
    if(error)setMessage(error.code==="23505"?t.account.duplicate:error.message);
    else{form.reset();setParentId("");setBehavior("posting");setMessage(t.account.success);router.refresh()}
    setBusy(false);
  }

  return <form className="panel accountForm" onSubmit={submit}>
    <div className="topline compact"><div><h2 style={{margin:0}}>{ar?"إضافة حساب":"Add account"}</h2><div className="muted">{ar?"اختر التصنيف والسلوك المحاسبي؛ النوع والطبيعة يشتقان تلقائيًا.":"Choose the class and account behavior; type and normal balance are derived automatically."}</div></div><span className="badge">{balanceLabel[normalBalance]}</span></div>
    <div className="formGrid">
      <label className="field"><span>{ar?"التصنيف المحاسبي":"Accounting class"}</span><select value={accountClass} onChange={e=>{setAccountClass(e.target.value as AccountClass);setParentId("")}}>{ACCOUNT_CLASS_ORDER.map(k=><option key={k} value={k}>{accountClassLabel(k,ar)}</option>)}</select></label>
      <label className="field"><span>{ar?"سلوك الحساب":"Account behavior"}</span><select value={behavior} onChange={e=>setBehavior(e.target.value as "posting"|"group")}><option value="posting">{ar?"حساب ترحيل":"Posting account"}</option><option value="group">{ar?"حساب تجميعي / رقابي":"Group / control account"}</option></select></label>
      <label className="field"><span>{ar?"الحساب الأب (تجميعي فقط)":"Parent account (control only)"}</span><select value={parentId} onChange={e=>setParentId(e.target.value)}><option value="">{ar?"بدون حساب أب":"No parent"}</option>{parents.map(p=><option key={p.id} value={p.id}>{p.code} — {ar?(p.name_ar||p.name_en):p.name_en}</option>)}</select></label>
      <label className="field"><span>{t.common.code}</span><input name="code" inputMode="numeric" placeholder="1101" required/></label>
      <label className="field"><span>{t.account.arabicName}</span><input name="nameAr" dir="rtl" placeholder="ذمم العملاء" required/></label>
      <label className="field"><span>{t.account.englishName}</span><input name="nameEn" placeholder="Trade receivables" required/></label>
      <label className="field"><span>{ar?"النوع والطبيعة":"Type & nature"}</span><input value={`${type} · ${normalBalance}`} readOnly/></label>
    </div>
    <div className="muted" style={{marginTop:10}}>{behavior==="group"?(ar?"الحساب التجميعي لا يقبل الترحيل اليدوي ويمكن اختياره أبًا لحسابات من التصنيف نفسه.":"A group account cannot receive manual postings and can parent accounts in the same class."):(ar?"حساب الترحيل يقبل القيود ولا يمكن استخدامه حسابًا أبًا.":"A posting account accepts journal lines and cannot be selected as a parent.")}</div>
    {message&&<div className="message">{message}</div>}<div className="actions"><button className="button" disabled={busy}>{busy?t.common.creating:t.account.create}</button></div>
  </form>;
}
