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
import { DELETION_GRACE_DAYS } from "@/lib/account/trust";
import { SUPPORT_EMAIL, supportMailto } from "@/lib/config/support";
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

      <section
        className="os-welcome-preview"
        aria-label={text("معاينة واجهات BASOUL OS", "BASOUL OS interface preview")}
      >
        <h2>{text("هكذا تبدو مساحة العمل", "This is what the workspace looks like")}</h2>
        <p className="os-welcome-preview-disclosure">
          {text(
            "محاكاة توضيحية معلنة مبنية على واجهات المنتج الفعلية (لوحة القيادة والمشاريع والمهام والإشعارات) ببيانات مثال — ليست لقطة من حساب حقيقي.",
            "A declared illustrative simulation built from the actual product interfaces (dashboard, projects, tasks and notifications) with sample data — not a screenshot of a real account.",
          )}
        </p>
        <div className="os-welcome-frame" aria-hidden="true">
          <div className="os-welcome-frame-bar">
            <span />
            <span />
            <span />
            <strong>os.basoul.net</strong>
          </div>
          <div className="os-welcome-frame-body">
            <aside className="os-welcome-frame-side">
              <span className="is-active">{text("لوحة القيادة", "Dashboard")}</span>
              <span>{text("المشاريع", "Projects")}</span>
              <span>{text("المهام", "Tasks")}</span>
              <span>{text("المعرفة", "Knowledge")}</span>
              <span>{text("الإشعارات", "Notifications")}</span>
            </aside>
            <div className="os-welcome-frame-main">
              <div className="os-welcome-frame-row">
                <div className="os-welcome-frame-panel">
                  <h3>{text("المشاريع", "Projects")}</h3>
                  <p>{text("مشروع مثال — قيد التنفيذ", "Sample project — in progress")}</p>
                  <div className="os-welcome-frame-progress">
                    <span style={{ width: "68%" }} />
                  </div>
                  <p>{text("مشروع مثال ثانٍ — للمراجعة", "Second sample project — in review")}</p>
                  <div className="os-welcome-frame-progress">
                    <span style={{ width: "35%" }} />
                  </div>
                </div>
                <div className="os-welcome-frame-panel">
                  <h3>{text("المهام", "Tasks")}</h3>
                  <ul>
                    <li>
                      <span className="os-welcome-frame-dot is-done" />
                      {text("مهمة مكتملة (مثال)", "Completed task (sample)")}
                    </li>
                    <li>
                      <span className="os-welcome-frame-dot is-open" />
                      {text("مهمة قيد التنفيذ (مثال)", "Task in progress (sample)")}
                    </li>
                    <li>
                      <span className="os-welcome-frame-dot is-open" />
                      {text("مهمة قادمة (مثال)", "Upcoming task (sample)")}
                    </li>
                  </ul>
                </div>
              </div>
              <div className="os-welcome-frame-panel os-welcome-frame-activity">
                <h3>{text("الإشعارات والنشاط", "Notifications and activity")}</h3>
                <p>
                  {text(
                    "اكتملت المهمة: مثال على إشعار نشاط داخل مساحة العمل.",
                    "Task completed: a sample activity notification inside the workspace.",
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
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

      <section className="os-welcome-faq" id="faq" aria-labelledby="os-welcome-faq-title">
        <h2 id="os-welcome-faq-title">{text("أسئلة شائعة ودعم", "Frequently asked questions and support")}</h2>
        <details>
          <summary>{text("كيف أطلب الانضمام للاختبار المغلق؟", "How do I request to join the closed test?")}</summary>
          <p>
            {text(
              "راسلنا من زر طلب الانضمام أعلاه وسنضيفك عند توفر مقعد. التسجيل العام غير مفتوح بعد.",
              "Write to us from the join-request button above and we will add you when a seat opens. Public sign-up is not open yet.",
            )}
          </p>
        </details>
        <details>
          <summary>{text("هل أستطيع تصدير بياناتي؟", "Can I export my data?")}</summary>
          <p>
            {text(
              "نعم. من إعدادات الملف الشخصي داخل التطبيق يمكنك تنزيل نسخة قابلة للقراءة من بيانات حسابك الشخصية وعضوياتك بصيغة JSON أو CSV، دون بيانات أعضاء آخرين.",
              "Yes. From your profile settings in the app you can download a readable copy of your personal account data and memberships as JSON or CSV, without other members' data.",
            )}
          </p>
        </details>
        <details>
          <summary>{text("كيف أحذف حسابي وبياناتي؟", "How do I delete my account and data?")}</summary>
          <p>
            {text(
              `من إعدادات الملف الشخصي داخل التطبيق، بتأكيد صريح ومهلة ${DELETION_GRACE_DAYS} يوماً يمكنك الإلغاء خلالها قبل الحذف النهائي لبياناتك الشخصية وعضوياتك. المؤسسات المشتركة تبقى لأعضائها. ودون تسجيل دخول يمكنك تقديم الطلب من صفحة حذف الحساب.`,
              `From your profile settings in the app, with explicit confirmation and a ${DELETION_GRACE_DAYS}-day grace period to cancel before your personal data and memberships are permanently deleted. Shared organizations remain for their members. Without signing in, you can submit the request from the account-deletion page.`,
            )}
          </p>
        </details>
        <details>
          <summary>{text("كيف أتواصل مع الدعم؟", "How do I contact support?")}</summary>
          <p>
            {text("راسل الدعم على ", "Email support at ")}
            <a href={supportMailto(text("طلب دعم BASOUL OS", "BASOUL OS support request"))}>{SUPPORT_EMAIL}</a>
            {text(
              " من بريد حسابك إن أمكن، دون إرسال كلمة مرور أو رمز دخول.",
              " from your account email if possible, without sending a password or sign-in code.",
            )}
          </p>
        </details>
      </section>

      <footer className="os-welcome-footer">
        <a href="/privacy">
          {text("سياسة الخصوصية", "Privacy policy")}
        </a>
        <a href="/terms">
          {text("شروط الاستخدام", "Terms of use")}
        </a>
        <a href="https://legal.basoul.net/account-deletion/">
          {text("حذف الحساب", "Delete account")}
        </a>
        <a href="#faq">{text("الأسئلة الشائعة", "FAQ")}</a>
        <a href={supportMailto(text("طلب دعم BASOUL OS", "BASOUL OS support request"))}>
          {text("الدعم", "Support")}: {SUPPORT_EMAIL}
        </a>
      </footer>
    </main>
  );
}
