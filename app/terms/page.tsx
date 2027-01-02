import type { Metadata } from "next";
import "../legal.css";

export const metadata: Metadata = {
  title: "شروط استخدام BASOUL OS | BASOUL OS Terms of Use",
  description:
    "شروط استخدام BASOUL OS في مرحلة الاختبار المغلق: الحسابات بالدعوة، مسؤولية المحتوى، وحدود الخدمة.",
  alternates: { canonical: "https://os.basoul.net/terms" },
  robots: { index: true, follow: true },
};

// DRAFT for owner gate: BASOUL OS had no published terms before this page.
// Clauses on content licence, availability, suspension and liability are
// new legal positions and must be approved by the owner before merge.
export default function TermsPage() {
  return (
    <main className="os-legal">
      <h1>شروط استخدام BASOUL OS</h1>
      <p className="os-legal-meta">
        آخر تحديث: 2 يناير 2027. المسؤول: ELSHENAWY RAFIK ELSHENAWY RADWAN.
        التواصل:{" "}
        <a href="mailto:yosseuf.radwan@gmail.com">yosseuf.radwan@gmail.com</a>.
      </p>

      <h2>1. طبيعة الخدمة الحالية</h2>
      <p>
        BASOUL OS منصة عمل للفرق والمؤسسات الصغيرة (مشاريع ومهام وملفات ومعرفة
        وإشعارات ومعاملات حكومية) وهي حاليًا في اختبار مغلق لمختبرين مختارين،
        والإطلاق العام لم يُفتح بعد. الحسابات بالدعوة أو بطلب انضمام يُقبل،
        والخدمة مخصصة للبالغين 18 عامًا فأكثر. لا تُعرض حاليًا خطط مدفوعة ولا
        تُحصَّل أي مبالغ عبر الخدمة؛ وأي طرح مدفوع مستقبلي سيكون بشروط وأسعار
        تُنشر قبل الشراء.
      </p>

      <h2>2. حسابك ومسؤوليتك</h2>
      <p>
        أنت مسؤول عن سرية بيانات دخولك وعن النشاط الذي يجري عبر حسابك، وعن
        صحة البيانات التي تدخلها. لا تشارك كلمة مرورك أو رمز دخولك مع أي شخص،
        بما في ذلك فريق الدعم. أبلغنا فورًا عند الاشتباه في وصول غير مصرح به.
      </p>

      <h2>3. الاستخدام المقبول</h2>
      <p>
        تستخدم الخدمة لأغراض عمل مشروعة فقط، ولا تدخل إلا بيانات تملك صلاحية
        معالجتها. يُحظر محاولة الوصول إلى بيانات مؤسسة لا تنتمي إليها، أو
        تجاوز ضوابط الصلاحيات، أو تعطيل الخدمة أو إثقالها، أو استخدامها بما
        يخالف القانون أو حقوق الآخرين.
      </p>

      <h2>4. محتواك ومساحة العمل المشتركة</h2>
      <p>
        تبقى ملكية المحتوى الذي تدخله لك أو لمؤسستك. وتمنحنا ترخيصًا محدودًا
        بمعالجة هذا المحتوى وتخزينه وعرضه بالقدر اللازم لتشغيل الخدمة
        ومزاياها التي تطلبها (ومنها التحليل الذي تختاره). بيانات مساحة العمل
        متاحة لأعضاء المؤسسة وفق عضويتهم وصلاحياتهم؛ فما تضعه في مساحة مشتركة
        قد يراه أعضاؤها المصرح لهم ويبقى للمؤسسة حتى لو غادرتها أو حذفت حسابك
        الشخصي.
      </p>

      <h2>5. خدمات ومزودون خارجيون</h2>
      <p>
        تعتمد الخدمة على مزودين خارجيين (منهم Supabase وVercel وSentry
        وOpenAI عند استخدام مزايا التحليل والمحادثة) كما تفصّل{" "}
        <a href="/privacy">سياسة الخصوصية</a>. وحدة المعاملات الحكومية وإضافة
        المتصفح تقرآن صفحات بلدي أعمال التي تفتحها بنفسك بعد تسجيل دخولك هناك؛
        لا نطلب كلمة مرور بلدي ولا نخزنها، وBASOUL OS ليست جهة حكومية ولا
        تمثل بلدي، وبيانات المعاملات المعروضة للمتابعة الداخلية ولا تغني عن
        الرجوع إلى الجهة الرسمية.
      </p>

      <h2>6. التصدير والحذف</h2>
      <p>
        يمكنك من إعدادات ملفك الشخصي تنزيل نسخة من بيانات حسابك الشخصية
        وعضوياتك (JSON أو CSV)، وطلب حذف حسابك بمهلة إلغاء 30 يومًا قبل الحذف
        النهائي لبياناتك الشخصية وعضوياتك، وفق ما تفصّله سياسة الخصوصية.
        المؤسسات المشتركة تبقى لأعضائها.
      </p>

      <h2>7. توفر الخدمة وحدودها في الاختبار المغلق</h2>
      <p>
        لأن الخدمة في اختبار مغلق، قد تتغير المزايا أو تُوقَف مؤقتًا للصيانة
        أو التطوير، ولا نقدم ضمان توفر مستمر أو خلو من الأخطاء. تُقدم الخدمة
        «كما هي» في هذه المرحلة، ولا نتحمل مسؤولية أضرار غير مباشرة ناشئة عن
        استخدامها أو تعذر استخدامها، وذلك بالقدر الذي يسمح به القانون المعمول
        به. لا تعتمد على الخدمة وحدها لحفظ نسختك الوحيدة من مستندات جوهرية؛
        احتفظ بنسخك الخاصة.
      </p>

      <h2>8. إيقاف الحساب</h2>
      <p>
        يجوز إيقاف حساب أو وصول يخالف هذه الشروط أو يهدد أمن الخدمة أو بيانات
        الآخرين، مع إشعار صاحب الحساب متى أمكن. ويجوز لك التوقف عن الاستخدام
        وطلب حذف حسابك في أي وقت وفق البند 6.
      </p>

      <h2>9. تعديل الشروط</h2>
      <p>
        قد تُحدَّث هذه الشروط مع تطور الخدمة وخروجها من الاختبار المغلق،
        وتُنشر النسخة المحدثة هنا مع تاريخها. استمرارك في الاستخدام بعد النشر
        يعني قبول النسخة المحدثة. للأسئلة راسلنا على بريد التواصل أعلاه.
      </p>

      <section className="os-legal-en" dir="ltr" lang="en">
        <h1>BASOUL OS Terms of Use</h1>
        <p className="os-legal-meta">
          Last updated: January 2, 2027. Operator: ELSHENAWY RAFIK ELSHENAWY
          RADWAN. Contact:{" "}
          <a href="mailto:yosseuf.radwan@gmail.com">yosseuf.radwan@gmail.com</a>
          .
        </p>

        <h2>1. Current nature of the service</h2>
        <p>
          BASOUL OS is a work platform for teams and small organizations
          (projects, tasks, files, knowledge, notifications and government
          transactions), currently in closed testing for selected testers;
          public launch is not open yet. Accounts are by invitation or
          accepted join request, and the service is for adults aged 18 and
          over. No paid plans are currently offered and no amounts are
          collected through the service; any future paid offering will have
          terms and prices published before purchase.
        </p>

        <h2>2. Your account and responsibility</h2>
        <p>
          You are responsible for keeping your sign-in credentials secret and
          for activity under your account, and for the accuracy of data you
          enter. Never share your password or sign-in code with anyone,
          including support. Notify us promptly of suspected unauthorized
          access.
        </p>

        <h2>3. Acceptable use</h2>
        <p>
          Use the service only for lawful work purposes, and submit only data
          you are authorized to process. Attempting to access an
          organization&apos;s data you do not belong to, bypassing permission
          controls, disrupting or overloading the service, or using it in
          violation of law or others&apos; rights is prohibited.
        </p>

        <h2>4. Your content and shared workspaces</h2>
        <p>
          Content you enter remains owned by you or your organization. You
          grant us a limited licence to process, store and display it as
          needed to operate the service and the features you request
          (including analysis you choose). Workspace data is available to
          organization members according to membership and permissions; what
          you place in a shared workspace may be seen by its authorized
          members and remains with the organization even if you leave it or
          delete your personal account.
        </p>

        <h2>5. External services and providers</h2>
        <p>
          The service relies on external providers (including Supabase,
          Vercel, Sentry, and OpenAI when analysis/conversation features are
          used), as detailed in the <a href="/privacy">Privacy Policy</a>.
          The government-transactions module and browser extension read
          Balady Business pages you open yourself after signing in there; we
          never ask for or store your Balady password. BASOUL OS is not a
          government body and does not represent Balady, and transaction data
          shown is for internal follow-up and does not replace checking with
          the official authority.
        </p>

        <h2>6. Export and deletion</h2>
        <p>
          From your profile settings you can download a copy of your personal
          account data and memberships (JSON or CSV) and request account
          deletion with a 30-day cancellation grace period before permanent
          deletion of your personal data and memberships, as detailed in the
          Privacy Policy. Shared organizations remain for their members.
        </p>

        <h2>7. Availability and limits during closed testing</h2>
        <p>
          Because the service is in closed testing, features may change or be
          paused for maintenance or development, and we do not guarantee
          continuous availability or freedom from errors. The service is
          provided &quot;as is&quot; at this stage, and we are not liable for
          indirect damages arising from its use or inability to use it, to
          the extent permitted by applicable law. Do not rely on the service
          alone to hold your only copy of essential documents; keep your own
          copies.
        </p>

        <h2>8. Account suspension</h2>
        <p>
          An account or access that violates these terms or threatens the
          security of the service or others&apos; data may be suspended, with
          notice to the account holder where possible. You may stop using the
          service and request account deletion at any time under section 6.
        </p>

        <h2>9. Changes to these terms</h2>
        <p>
          These terms may be updated as the service develops and leaves closed
          testing; the updated version will be published here with its date.
          Continued use after publication means acceptance of the updated
          version. For questions, contact us at the email above.
        </p>
      </section>

      <footer>
        <a href="/welcome">BASOUL OS</a>
        <a href="/privacy">سياسة الخصوصية / Privacy policy</a>
        <a href="https://legal.basoul.net/account-deletion/">
          حذف الحساب / Delete account
        </a>
      </footer>
    </main>
  );
}
