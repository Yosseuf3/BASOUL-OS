"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AddressLocationFields } from "@/components/address-location-fields";

export type CompanyProfile = {
  id:string; legal_name:string; display_name:string; tax_number:string|null; commercial_registration:string|null;
  address_line:string|null; city:string|null; region:string|null; country:string|null; phone:string|null; email:string|null; website:string|null;
  logo_url:string|null; invoice_footer:string|null; base_currency:string; timezone:string;
};

export function CompanyProfileForm({ profile, locale }:{ profile:CompanyProfile; locale:"ar"|"en" }) {
  const ar=locale==="ar"; const router=useRouter(); const [busy,setBusy]=useState(false); const [message,setMessage]=useState(""); const [logo,setLogo]=useState(profile.logo_url||"");
  const t=ar?{title:"بيانات المنشأة",sub:"حدّث البيانات التي تظهر في النظام والفواتير المطبوعة.",legal:"الاسم القانوني",display:"الاسم التجاري",tax:"الرقم الضريبي",cr:"السجل التجاري",address:"العنوان",phone:"الهاتف",email:"البريد الإلكتروني",website:"الموقع الإلكتروني",footer:"تذييل الفاتورة",upload:"رفع شعار",save:"حفظ التغييرات",saving:"جارٍ الحفظ…",success:"تم تحديث بيانات المنشأة بنجاح.",badFile:"استخدم صورة PNG أو JPG أو WEBP أو SVG بحجم لا يتجاوز 2MB."}:{title:"Company profile",sub:"Update the business details used across the app and printed invoices.",legal:"Legal name",display:"Trading name",tax:"VAT number",cr:"Commercial registration",address:"Address",phone:"Phone",email:"Email",website:"Website",footer:"Invoice footer",upload:"Upload logo",save:"Save changes",saving:"Saving…",success:"Company profile updated successfully.",badFile:"Use PNG, JPG, WEBP or SVG up to 2MB."};

  async function uploadLogo(file:File){
    if(file.size>2*1024*1024 || !["image/png","image/jpeg","image/webp","image/svg+xml"].includes(file.type)){setMessage(t.badFile);return;}
    setBusy(true); setMessage(""); const supabase=createClient(); const ext=(file.name.split(".").pop()||"png").toLowerCase(); const path=`${profile.id}/logo.${ext}`;
    const {error}=await supabase.storage.from("organization-logos").upload(path,file,{upsert:true,contentType:file.type});
    if(error){setMessage(error.message);setBusy(false);return;}
    const {data}=supabase.storage.from("organization-logos").getPublicUrl(path); setLogo(data.publicUrl);
    const {error:updateError}=await supabase.from("organizations").update({logo_url:data.publicUrl,updated_at:new Date().toISOString()}).eq("id",profile.id);
    setMessage(updateError?.message||t.success); setBusy(false); router.refresh();
  }

  async function submit(e:FormEvent<HTMLFormElement>){e.preventDefault();setBusy(true);setMessage("");const d=new FormData(e.currentTarget);const supabase=createClient();const val=(n:string)=>String(d.get(n)||"").trim()||null;
    const {error}=await supabase.from("organizations").update({legal_name:val("legal_name"),display_name:val("display_name"),tax_number:val("tax_number"),commercial_registration:val("commercial_registration"),address_line:val("address_line"),city:val("city"),region:val("region"),country:val("country"),phone:val("phone"),email:val("email"),website:val("website"),invoice_footer:val("invoice_footer"),logo_url:logo||null,updated_at:new Date().toISOString()}).eq("id",profile.id);
    setMessage(error?.message||t.success);setBusy(false);if(!error)router.refresh();}

  return <form className="settingsCard" onSubmit={submit}>
    <div className="settingsHeader"><div><h2>{t.title}</h2><p>{t.sub}</p></div><div className="logoEditor">{logo?<img src={logo} alt="Company logo"/>:<div className="logoPlaceholder">B</div>}<label className="uploadButton">{t.upload}<input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" hidden onChange={e=>e.target.files?.[0]&&uploadLogo(e.target.files[0])}/></label></div></div>
    <div className="settingsGrid">
      <label className="field"><span>{t.legal}</span><input name="legal_name" defaultValue={profile.legal_name} required/></label><label className="field"><span>{t.display}</span><input name="display_name" defaultValue={profile.display_name} required/></label>
      <label className="field"><span>{t.tax}</span><input name="tax_number" defaultValue={profile.tax_number||""}/></label><label className="field"><span>{t.cr}</span><input name="commercial_registration" defaultValue={profile.commercial_registration||""}/></label>
      <label className="field wide"><span>{t.address}</span><input name="address_line" defaultValue={profile.address_line||""}/></label>
      <AddressLocationFields locale={locale} initialCountry={profile.country||"Saudi Arabia"} initialRegion={profile.region||""} initialCity={profile.city||""}/>
      <label className="field"><span>{t.phone}</span><input name="phone" type="tel" defaultValue={profile.phone||""}/></label><label className="field"><span>{t.email}</span><input name="email" type="email" defaultValue={profile.email||""}/></label><label className="field"><span>{t.website}</span><input name="website" defaultValue={profile.website||""}/></label>
      <label className="field wide"><span>{t.footer}</span><input name="invoice_footer" defaultValue={profile.invoice_footer||""}/></label>
    </div>{message&&<div className="message">{message}</div>}<div className="actions"><button className="button" disabled={busy}>{busy?t.saving:t.save}</button></div>
  </form>;
}
