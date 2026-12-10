import { OnboardingForm } from "@/components/onboarding-form";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getCurrentMembership } from "@/lib/current-membership";
import { getLocale } from "@/lib/locale";
import { redirect } from "next/navigation";

export default async function OnboardingPage() {
  const locale = await getLocale();
  const ar = locale === "ar";
  const { user, membership } = await getCurrentMembership();
  if (!user) redirect("/login");
  if (membership) redirect("/dashboard");

  return <div className="center"><section className="card">
    <div className="topline compact"><div className="brand">BASOUL <span>ACCOUNTING</span></div><LanguageSwitcher locale={locale} label={ar ? "English" : "العربية"}/></div>
    <h1>{ar ? "أنشئ شركتك" : "Create your company"}</h1>
    <p className="muted">{ar ? "سنجهز تلقائيًا البنية المحاسبية والفترات المالية والصلاحيات ودليل الحسابات الابتدائي." : "We will provision the accounting foundation, fiscal periods, roles, and starter chart of accounts automatically."}</p>
    <OnboardingForm locale={locale}/>
  </section></div>;
}
