"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Locale } from "@/lib/i18n";

export function OnboardingForm({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setMessage("");

    try {
      const data = new FormData(event.currentTarget);
      const supabase = createClient();
      const { data: organizationId, error } = await supabase.rpc("create_organization_with_owner", {
        p_legal_name: String(data.get("legalName") || ""),
        p_display_name: String(data.get("displayName") || ""),
        p_base_currency: String(data.get("currency") || "SAR"),
        p_tax_number: String(data.get("taxNumber") || "") || null,
        p_timezone: "Asia/Riyadh",
      });

      if (error) {
        setMessage(error.message);
        return;
      }

      if (!organizationId) {
        setMessage(ar ? "تمت معالجة الطلب لكن تعذر تحديد الشركة الجديدة." : "The request completed but the new company could not be resolved.");
        return;
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setMessage(ar ? "تم إنشاء الشركة لكن تعذر التحقق من جلسة المستخدم. أعد تسجيل الدخول." : "The company was created, but the user session could not be verified. Please sign in again.");
        return;
      }

      const { data: membership, error: membershipError } = await supabase
        .from("organization_memberships")
        .select("organization_id,role,status")
        .eq("user_id", user.id)
        .eq("organization_id", organizationId)
        .eq("status", "active")
        .maybeSingle();

      if (membershipError || !membership) {
        setMessage(ar ? "تم إنشاء الشركة لكن لم يكتمل ربط صلاحيات الوصول. لم يتم إنشاء شركة أخرى؛ يرجى المحاولة بعد تحديث الصفحة." : "The company was created, but access provisioning did not complete. No duplicate company will be created; refresh the page before retrying.");
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return <form className="stack" onSubmit={submit}>
    <label className="field"><span>{ar ? "الاسم القانوني للشركة" : "Legal company name"}</span><input name="legalName" required /></label>
    <label className="field"><span>{ar ? "اسم العرض" : "Display name"}</span><input name="displayName" required /></label>
    <label className="field"><span>{ar ? "الرقم الضريبي" : "Tax number"}</span><input name="taxNumber" inputMode="numeric" /></label>
    <label className="field"><span>{ar ? "العملة الأساسية" : "Base currency"}</span><select name="currency" defaultValue="SAR"><option value="SAR">SAR — {ar ? "ريال سعودي" : "Saudi Riyal"}</option><option value="USD">USD — {ar ? "دولار أمريكي" : "US Dollar"}</option><option value="EUR">EUR — {ar ? "يورو" : "Euro"}</option></select></label>
    {message && <div className="message">{message}</div>}
    <button className="button" type="submit" disabled={busy}>{busy ? (ar ? "جارٍ إنشاء الشركة…" : "Creating company…") : (ar ? "إنشاء الشركة" : "Create company")}</button>
  </form>;
}
