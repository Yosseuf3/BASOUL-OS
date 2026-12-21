"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { APP_INFO } from "@/lib/config/app-info";
import { useLanguage } from "@/components/i18n/language-provider";
import "../login/login.css";

const APPROVED_ASSET_REF = "3122092e9bc18acd696911aeb54eee7a3dcc26e2";
const APPROVED_ASSET_ROOT = `https://raw.githubusercontent.com/Yosseuf3/BASOUL-OS/${APPROVED_ASSET_REF}/brand/basoul/assets`;
const BASOUL_SYMBOL = `${APPROVED_ASSET_ROOT}/symbol/BASOUL_Symbol_Master.png`;
const BASOUL_WORDMARK = `${APPROVED_ASSET_ROOT}/wordmark/BASOUL_Wordmark_Master.png`;

const JOIN_MAILTO =
  "mailto:yosseuf.radwan@gmail.com?subject=" +
  encodeURIComponent("طلب الانضمام لاختبار BASOUL OS المغلق");

export default function SignupPage() {
  const router = useRouter();
  const { locale, text } = useLanguage();

  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) router.replace("/onboarding");
    });
  }, [router]);

  return (
    <main className="basoul-password-page" dir={locale === "ar" ? "rtl" : "ltr"}>
      <section className="basoul-password-card" aria-labelledby="basoul-signup-title">
        <div className="basoul-password-brand" aria-label="BASOUL approved identity">
          <img className="basoul-password-symbol" src={BASOUL_SYMBOL} width="70" height="84" alt="BASOUL symbol" />
          <span>AI-NATIVE ECOSYSTEM</span>
          <img className="basoul-password-wordmark" src={BASOUL_WORDMARK} width="260" height="68" alt="BASOUL" />
        </div>
        <div className="basoul-password-copy">
          <h1 id="basoul-signup-title">{text("طلب الانضمام للاختبار المغلق", "Request to join the closed test")}</h1>
          <p>{text("BASOUL OS في اختبار مغلق حالياً لمختبرين مختارين، والتسجيل العام غير مفتوح بعد. راسلنا بطلب الانضمام وسنضيفك عند توفر مقعد.", "BASOUL OS is currently in closed testing for selected testers, and public sign-up is not open yet. Write to us to request a seat and we will add you when one opens.")}</p>
        </div>
        <div className="basoul-password-info" role="status">
          {text("لا يوجد تسجيل عام في هذه المرحلة — الانضمام بالدعوة فقط أثناء الاختبار المغلق.", "There is no public sign-up at this stage — joining is by invitation only during the closed test.")}
        </div>
        <div style={{ display: "grid", gap: 12, marginTop: 18 }}>
          <a
            href={JOIN_MAILTO}
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              minHeight: 52,
              borderRadius: 12,
              background: "linear-gradient(100deg,#2563EB,#38B2F6)",
              color: "#fff",
              fontWeight: 700,
              fontSize: 16,
              textDecoration: "none",
              boxShadow: "0 12px 34px rgba(37,99,235,.22)",
            }}
          >
            {text("اطلب الانضمام للاختبار المغلق", "Request to join the closed test")}
          </a>
          <Link className="basoul-signup-cta" href="/login">
            {text("تسجيل الدخول للمختبرين", "Tester sign in")}
          </Link>
        </div>
        <div className="basoul-auth-switch">
          <span>{text("لديك حساب مختبر بالفعل؟", "Already have a tester account?")}</span>
          <Link className="basoul-password-link" href="/login">{text("تسجيل الدخول", "Sign in")}</Link>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: 18, marginTop: 16, flexWrap: "wrap" }}>
          <a className="basoul-password-link" href="https://legal.basoul.net/privacy/">
            {text("سياسة الخصوصية", "Privacy policy")}
          </a>
          <a className="basoul-password-link" href="https://legal.basoul.net/account-deletion/">
            {text("حذف الحساب", "Delete account")}
          </a>
          <a className="basoul-password-link" href="mailto:yosseuf.radwan@gmail.com?subject=BASOUL%20OS%20support%20request">
            {text("الدعم", "Support")}
          </a>
        </div>
        <small>{APP_INFO.fullLabel}</small>
      </section>
    </main>
  );
}
