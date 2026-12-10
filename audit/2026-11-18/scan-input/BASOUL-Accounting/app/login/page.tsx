import { AuthForm } from "@/components/auth-form";
import { LanguageSwitcher } from "@/components/language-switcher";
import { createClient } from "@/lib/supabase/server";
import { getDictionary } from "@/lib/locale";
import { redirect } from "next/navigation";
import "./login.css";

const BASOUL_PRIMARY_LOGO = "https://raw.githubusercontent.com/Yosseuf3/YOSSEUF--OS/38d91f6856287b7075473ad75e2765224c2ca7e2/brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png";

export default async function LoginPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) redirect("/");
  const { locale, dictionary: t } = await getDictionary();
  const ar = locale === "ar";

  return (
    <main className="basoulLogin" dir={ar ? "rtl" : "ltr"}>
      <div className="basoulLoginAmbient" aria-hidden="true" />
      <section className="basoulLoginShell">
        <div className="basoulLoginBrandRow">
          <img className="basoulLoginLogo" src={BASOUL_PRIMARY_LOGO} alt="BASOUL" />
          <div className="basoulLoginLanguage"><LanguageSwitcher locale={locale} label={t.language} /></div>
        </div>

        <div className="basoulLoginKicker">BASOUL · ACCOUNTING · SECURE ACCESS</div>
        <h1>{ar ? "مرحبًا بعودتك" : "Welcome back"}</h1>
        <p className="basoulLoginLead">{ar ? "ادخل إلى مساحة العمل المالية والتشغيلية من بوابة BASOUL الموحدة." : "Enter your financial and operational workspace through the unified BASOUL access surface."}</p>

        <div className="basoulLoginAuth">
          <AuthForm locale={locale} />
        </div>

        <div className="basoulLoginFoot">
          <span className="basoulLoginDot" />
          <span>{ar ? "اتصال مشفر · جلسة آمنة" : "Encrypted connection · Secure session"}</span>
        </div>
      </section>
    </main>
  );
}
