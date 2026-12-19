"use client";

import Link from "next/link";
import {
  Bell,
  Building2,
  FolderKanban,
  Library,
  ClipboardList,
  ShieldCheck,
} from "lucide-react";
import { useLanguage } from "@/components/i18n/language-provider";
import primaryLogo from "@/brand/basoul/assets/primary-logo/BASOUL_Primary_Logo_Master.png";
import "./welcome.css";

const JOIN_MAILTO =
  "mailto:yosseuf.radwan@gmail.com?subject=" +
  encodeURIComponent("طلب الانضمام لاختبار BASOUL OS المغلق");

export default function WelcomePage() {
  const { locale, text } = useLanguage();

  const features = [
    {
      icon: Building2,
      title: text("مساحات عمل للمؤسسات", "Organization workspaces"),
      body: text(
        "مساحة واحدة لكل مؤسسة، بأعضاء وصلاحيات تحدد من يرى ماذا ومن يعدّل ماذا.",
        "One workspace per organization, with members and permissions that control who sees and edits what.",
      ),
    },
    {
      icon: FolderKanban,
      title: text("المشاريع في مكان واحد", "Projects in one place"),
      body: text(
        "تابع مشاريع فريقك وحالتها وتقدمها دون التنقل بين ملفات ورسائل متفرقة.",
        "Track your team's projects, their status and progress without scattered files and threads.",
      ),
    },
    {
      icon: ClipboardList,
      title: text("مهام واضحة المسؤولية", "Tasks with clear ownership"),
      body: text(
        "أنشئ المهام واربطها بالمشاريع وتابع التنفيذ والأولويات والمواعيد.",
        "Create tasks, link them to projects, and follow execution, priorities and due dates.",
      ),
    },
    {
      icon: Library,
      title: text("ملفات ومعرفة الفريق", "Team files and knowledge"),
      body: text(
        "احفظ الملفات والملاحظات والمراجع داخل مساحة العمل، متاحة لمن تسمح لهم الصلاحيات.",
        "Keep files, notes and references inside the workspace, available to those with permission.",
      ),
    },
    {
      icon: Bell,
      title: text("إشعارات ونشاط", "Notifications and activity"),
      body: text(
        "اعرف ما تغيّر في مساحة عملك من الإشعارات وسجل النشاط بدل مطاردة التحديثات.",
        "See what changed in your workspace through notifications and an activity log instead of chasing updates.",
      ),
    },
    {
      icon: ShieldCheck,
      title: text("وصول مضبوط بالصلاحيات", "Permission-controlled access"),
      body: text(
        "بيانات كل مؤسسة منفصلة، والوصول مرتبط بالعضوية والصلاحية لا بمجرد امتلاك رابط.",
        "Each organization's data stays separate, and access follows membership and permission, not just having a link.",
      ),
    },
  ];

  return (
    <main className="os-welcome" dir={locale === "ar" ? "rtl" : "ltr"}>
      <header className="os-welcome-hero">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          className="os-welcome-logo"
          src={primaryLogo.src}
          width={713}
          height={222}
          alt="BASOUL"
        />
        <p className="os-welcome-status" role="status">
          {text(
            "في اختبار مغلق حالياً على Google Play لمختبرين مختارين في السعودية ومصر، والإطلاق العام لم يُفتح بعد.",
            "Currently in closed testing on Google Play for selected testers in Saudi Arabia and Egypt. Public launch is not open yet.",
          )}
        </p>
        <h1>
          {text(
            "مساحة عمل مؤسستك: مشاريعها ومهامها وملفاتها في مكان واحد",
            "Your organization's workspace: projects, tasks and files in one place",
          )}
        </h1>
        <p className="os-welcome-lead">
          {text(
            "BASOUL OS منصة عمل للفرق والمؤسسات الصغيرة تنظم المشاريع والمهام والملفات والمعرفة والإشعارات داخل مساحة عمل واحدة بصلاحيات واضحة، بالعربية والإنجليزية وعلى الويب والجوال.",
            "BASOUL OS is a work platform for teams and small organizations that organizes projects, tasks, files, knowledge and notifications in one workspace with clear permissions, in Arabic and English, on web and mobile.",
          )}
        </p>
        <div className="os-welcome-actions">
          <Link className="os-welcome-primary" href="/login">
            {text("تسجيل الدخول للمختبرين", "Tester sign in")}
          </Link>
          <a className="os-welcome-secondary" href={JOIN_MAILTO}>
            {text("اطلب الانضمام للاختبار المغلق", "Request to join the closed test")}
          </a>
        </div>
      </header>

      <section
        className="os-welcome-features"
        aria-label={text("مزايا BASOUL OS", "BASOUL OS features")}
      >
        {features.map((feature) => (
          <article className="os-welcome-card" key={feature.title}>
            <feature.icon size={26} aria-hidden="true" />
            <h2>{feature.title}</h2>
            <p>{feature.body}</p>
          </article>
        ))}
      </section>

      <section className="os-welcome-note">
        <h2>{text("أين وصلنا الآن؟", "Where are we now?")}</h2>
        <p>
          {text(
            "نختبر BASOUL OS حالياً مع مجموعة مختارة من المختبرين قبل فتح الإطلاق العام. إن كنت من المختبرين سجّل دخولك من الزر أعلاه، وإن رغبت في الانضمام للاختبار راسلنا وسنضيفك عند توفر مقعد.",
            "We are currently testing BASOUL OS with a selected group of testers before opening public launch. If you are a tester, sign in above; if you would like to join the test, write to us and we will add you when a seat opens.",
          )}
        </p>
      </section>

      <footer className="os-welcome-footer">
        <a href="https://legal.basoul.net/privacy/">
          {text("سياسة الخصوصية", "Privacy policy")}
        </a>
        <a href="https://legal.basoul.net/account-deletion/">
          {text("حذف الحساب", "Delete account")}
        </a>
        <a href="mailto:yosseuf.radwan@gmail.com">
          {text("تواصل معنا", "Contact us")}
        </a>
      </footer>
    </main>
  );
}
