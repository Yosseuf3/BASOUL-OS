"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";
import { op } from "@/lib/operational-i18n";
import { AddressLocationFields } from "@/components/address-location-fields";

type ContactType = "customer" | "supplier" | "both";

export function ContactForm({ organizationId, receivableAccountId, payableAccountId, locale, fixedType }: { organizationId: string; receivableAccountId?: string | null; payableAccountId?: string | null; locale: Locale; fixedType?: "customer" | "supplier" }) {
  const t = op(locale); const ar = locale === "ar";
  const [type, setType] = useState<ContactType>(fixedType || "customer");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const typeLabel: Record<ContactType,string> = { customer:t.contact.customer, supplier:t.contact.supplier, both:t.contact.both };
  const a = ar ? {address:"العنوان",postal:"الرمز البريدي",additional:"الرقم الإضافي",section:"العنوان الوطني / البريدي"} : {address:"Address",postal:"Postal code",additional:"Additional number",section:"Postal / national address"};
  const effectiveType = fixedType || type;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    const form = event.currentTarget; const data = new FormData(form); const supabase = createClient();
    const val = (name:string) => String(data.get(name) || "").trim() || null;
    const { error } = await supabase.from("contacts").insert({
      organization_id: organizationId, type: effectiveType,
      code: String(data.get("code") || "").trim(), legal_name: String(data.get("legalName") || "").trim(), display_name: String(data.get("displayName") || "").trim(),
      tax_number: val("taxNumber"), email: val("email"), phone: val("phone"),
      address_line: val("addressLine"), city: val("city"), region: val("region"), postal_code: val("postalCode"), country: val("country"), additional_number: val("additionalNumber"),
      receivable_account_id: effectiveType === "supplier" ? null : receivableAccountId || null,
      payable_account_id: effectiveType === "customer" ? null : payableAccountId || null,
      is_active: true,
    });
    if (error) setMessage(error.code === "23505" ? t.contact.duplicate : error.message);
    else { form.reset(); if(!fixedType)setType("customer"); setMessage(t.contact.success); router.refresh(); }
    setBusy(false);
  }

  const addTitle = fixedType === "customer" ? (ar?"إضافة عميل":"Add customer") : fixedType === "supplier" ? (ar?"إضافة مورد":"Add supplier") : t.contact.add;
  const addHint = fixedType === "customer" ? (ar?"أنشئ سجل عميل مستقل مرتبط بالذمم المدينة.":"Create a dedicated customer record linked to receivables.") : fixedType === "supplier" ? (ar?"أنشئ سجل مورد مستقل مرتبط بالذمم الدائنة.":"Create a dedicated supplier record linked to payables.") : t.contact.addHint;

  return <form className="panel accountForm" onSubmit={submit}>
    <div className="topline compact"><div><h2 style={{ margin: 0 }}>{addTitle}</h2><div className="muted">{addHint}</div></div><span className="badge">{typeLabel[effectiveType]}</span></div>
    <div className="formGrid">
      {!fixedType&&<label className="field"><span>{t.common.type}</span><select value={type} onChange={(event) => setType(event.target.value as ContactType)}><option value="customer">{t.contact.customer}</option><option value="supplier">{t.contact.supplier}</option><option value="both">{t.contact.both}</option></select></label>}
      <label className="field"><span>{t.common.code}</span><input name="code" placeholder={fixedType==="supplier"?"SUP-001":"CUST-001"} required /></label>
      <label className="field"><span>{t.contact.legalName}</span><input name="legalName" required /></label>
      <label className="field"><span>{t.contact.displayName}</span><input name="displayName" required /></label>
      <label className="field"><span>{t.contact.taxNumber}</span><input name="taxNumber" inputMode="numeric" /></label>
      <label className="field"><span>{t.contact.email}</span><input name="email" type="email" /></label>
      <label className="field"><span>{t.contact.phone}</span><input name="phone" type="tel" /></label>
    </div>
    <div className="muted" style={{fontWeight:700,marginTop:4}}>{a.section}</div>
    <div className="formGrid">
      <label className="field" style={{gridColumn:"span 2"}}><span>{a.address}</span><input name="addressLine" /></label>
      <AddressLocationFields locale={locale} />
      <label className="field"><span>{a.postal}</span><input name="postalCode" inputMode="numeric" /></label>
      <label className="field"><span>{a.additional}</span><input name="additionalNumber" inputMode="numeric" /></label>
    </div>
    {message && <div className="message">{message}</div>}
    <div className="actions"><button className="button" disabled={busy}>{busy ? t.common.creating : fixedType==="supplier"?(ar?"إنشاء المورد":"Create supplier"):fixedType==="customer"?(ar?"إنشاء العميل":"Create customer"):t.contact.create}</button></div>
  </form>;
}
