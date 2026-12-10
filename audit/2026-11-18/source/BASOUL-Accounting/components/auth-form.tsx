"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ locale }: { locale: "ar" | "en" }) {
  const ar = locale === "ar";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") || "");
    const password = String(data.get("password") || "");
    const fullName = String(data.get("fullName") || "");
    const supabase = createClient();

    if (mode === "signup") {
      const { error, data: result } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: fullName } },
      });
      if (error) setMessage(error.message);
      else if (!result.session) setMessage(ar ? "تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيد العنوان ثم سجّل الدخول." : "Account created. Check your email to confirm your address, then sign in.");
      else window.location.replace("/");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) setMessage(error.message);
      else window.location.replace("/");
    }
    setBusy(false);
  }

  return (
    <form className="stack" onSubmit={submit}>
      {mode === "signup" && <label className="field"><span>{ar ? "الاسم الكامل" : "Full name"}</span><input name="fullName" required /></label>}
      <label className="field"><span>{ar ? "البريد الإلكتروني" : "Email"}</span><input name="email" type="email" autoComplete="email" dir="ltr" required /></label>
      <label className="field"><span>{ar ? "كلمة المرور" : "Password"}</span><input name="password" type="password" minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} dir="ltr" required /></label>
      {message && <div className="message">{message}</div>}
      <button className="button" disabled={busy}>{busy ? (ar ? "يرجى الانتظار…" : "Please wait…") : mode === "signin" ? (ar ? "تسجيل الدخول" : "Sign in") : (ar ? "إنشاء الحساب" : "Create account")}</button>
      <button className="button secondary" type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>
        {mode === "signin" ? (ar ? "إنشاء حساب جديد" : "Create a new account") : (ar ? "لدي حساب بالفعل" : "I already have an account")}
      </button>
    </form>
  );
}
