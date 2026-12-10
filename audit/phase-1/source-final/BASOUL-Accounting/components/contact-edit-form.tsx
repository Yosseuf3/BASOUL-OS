"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AddressLocationFields } from "@/components/address-location-fields";
import type { Locale } from "@/lib/i18n";

type Contact = {
  id:string; organization_id:string; type:"customer"|"supplier"|"both"; code:string; legal_name:string; display_name:string;
  tax_number:string|null; email:string|null; phone:string|null; address_line:string|null; city:string|null; region:string|null;
  postal_code:string|null; country:string|null; additional_number:string|null; is_active:boolean;
};

export function ContactEditForm({ contact, locale, canWrite }: { contact: Contact; locale: Locale; canWrite: boolean }) {
  const ar = locale === "ar";
  const router = useRouter();
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  const [active,setActive]=useState(contact.is_active);
  const t=ar?{
    details:"البيانات الأساسية",address:"العنوان الوطني / البريدي",type:"النوع",code:"الرمز",legal:"الاسم القانوني",display:"اسم العرض",tax:"الرقم الضريبي",email:"البريد الإلكتروني",phone:"الهاتف",addressLine:"العنوان",postal:"الرمز البريدي",additional:"الرقم الإضافي",status:"الحالة",active:"نشط",inactive:"موقوف",save:"حفظ التغييرات",saving:"جارٍ الحفظ…",success:"تم تحديث بيانات جهة التعامل بنجاح.",readonly:"صلاحيتك تتيح العرض فقط.",customer:"عميل",supplier:"مورد",both:"عميل ومورد"
  }:{
    details:"Basic details",address:"Postal / national address",type:"Type",code:"Code",legal:"Legal name",display:"Display name",tax:"VAT / Tax number",email:"Email",phone:"Phone",addressLine:"Address",postal:"Postal code",additional:"Additional number",status:"Status",active:"Active",inactive:"Inactive",save:"Save changes",saving:"Saving…",success:"Contact updated successfully.",readonly:"Your role has read-only access.",customer:"Customer",supplier:"Supplier",both:"Customer & Supplier"
  };
  const val=(d:FormData,n:string)=>String(d.get(n)||"").trim()||null;

  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(!canWrite)return; setBusy(true); setMessage("");
    const d=new FormData(e.currentTarget); const supabase=createClient();
    const {error}=await supabase.from("contacts").update({
      type:String(d.get("type")) as Contact["type"], code:String(d.get("code")||"").trim(), legal_name:String(d.get("legal_name")||"").trim(), display_name:String(d.get("display_name")||"").trim(),
      tax_number:val(d,"tax_number"), email:val(d,"email"), phone:val(d,"phone"), address_line:val(d,"address_line"), city:val(d,"city"), region:val(d,"region"), postal_code:val(d,"postal_code"), country:val(d,"country"), additional_number:val(d,"additional_number"), is_active:active
    }).eq("id",contact.id).eq("organization_id",contact.organization_id);
    setMessage(error?.message||t.success); setBusy(false); if(!error)router.refresh();
  }

  return <form className="settingsCard" onSubmit={submit}>
    {!canWrite&&<div className="message">{t.readonly}</div>}
    <div><h2 style={{marginTop:0}}>{t.details}</h2><div className="settingsGrid">
      <label className="field"><span>{t.type}</span><select name="type" defaultValue={contact.type} disabled={!canWrite}><option value="customer">{t.customer}</option><option value="supplier">{t.supplier}</option><option value="both">{t.both}</option></select></label>
      <label className="field"><span>{t.code}</span><input name="code" defaultValue={contact.code} required disabled={!canWrite}/></label>
      <label className="field"><span>{t.legal}</span><input name="legal_name" defaultValue={contact.legal_name} required disabled={!canWrite}/></label>
      <label className="field"><span>{t.display}</span><input name="display_name" defaultValue={contact.display_name} required disabled={!canWrite}/></label>
      <label className="field"><span>{t.tax}</span><input name="tax_number" defaultValue={contact.tax_number||""} disabled={!canWrite}/></label>
      <label className="field"><span>{t.email}</span><input name="email" type="email" defaultValue={contact.email||""} disabled={!canWrite}/></label>
      <label className="field"><span>{t.phone}</span><input name="phone" type="tel" defaultValue={contact.phone||""} disabled={!canWrite}/></label>
      <label className="field"><span>{t.status}</span><select value={active?"active":"inactive"} onChange={e=>setActive(e.target.value==="active")} disabled={!canWrite}><option value="active">{t.active}</option><option value="inactive">{t.inactive}</option></select></label>
    </div></div>
    <div><h2>{t.address}</h2><div className="settingsGrid">
      <label className="field wide"><span>{t.addressLine}</span><input name="address_line" defaultValue={contact.address_line||""} disabled={!canWrite}/></label>
      <AddressLocationFields locale={locale} initialCountry={contact.country||"Saudi Arabia"} initialRegion={contact.region||""} initialCity={contact.city||""}/>
      <label className="field"><span>{t.postal}</span><input name="postal_code" inputMode="numeric" defaultValue={contact.postal_code||""} disabled={!canWrite}/></label>
      <label className="field"><span>{t.additional}</span><input name="additional_number" inputMode="numeric" defaultValue={contact.additional_number||""} disabled={!canWrite}/></label>
    </div></div>
    {message&&<div className="message">{message}</div>}
    {canWrite&&<div className="actions"><button className="button" disabled={busy}>{busy?t.saving:t.save}</button></div>}
  </form>;
}
