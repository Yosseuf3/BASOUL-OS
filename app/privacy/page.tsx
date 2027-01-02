import type { Metadata } from "next";
import "../legal.css";

export const metadata: Metadata = {
  title: "سياسة خصوصية BASOUL OS | BASOUL OS Privacy Policy",
  description:
    "ما يجمعه BASOUL OS فعلاً ولماذا، والمزودون الذين يعالجون البيانات، وكيف تطلب مراجعتها أو حذفها.",
  alternates: { canonical: "https://os.basoul.net/privacy" },
  robots: { index: true, follow: true },
};

// Content mirrors the published store policy at
// https://legal.basoul.net/privacy/ (last updated 20 December 2026),
// plus factual disclosures for features shipped since: in-app export and
// deletion with a 30-day grace period (already announced on /welcome),
// and government-transaction records including Balady sync. No new
// promise is introduced here.
export default function PrivacyPage() {
  return (
    <main className="os-legal">
      <h1>سياسة خصوصية BASOUL OS</h1>
      <p className="os-legal-meta">
        آخر تحديث: 2 يناير 2027. تشمل هذه السياسة تطبيق Android وتطبيق الويب
        وخدمات API والخدمات الخلفية المرتبطة بمنظومة BASOUL OS. المسؤول:
        ELSHENAWY RAFIK ELSHENAWY RADWAN. التواصل:{" "}
        <a href="mailto:yosseuf.radwan@gmail.com">yosseuf.radwan@gmail.com</a>.
        الخدمة مخصصة للبالغين 18 عامًا فأكثر. سياسة المتجر منشورة أيضًا على{" "}
        <a href="https://legal.basoul.net/privacy/">legal.basoul.net/privacy</a>.
      </p>

      <h2>البيانات وأغراض استخدامها</h2>
      <p>
        نعالج البريد وبيانات الدخول ومعرّف المستخدم وعضوية المؤسسة وصلاحياتها
        للمصادقة وإدارة الحساب والوصول. تُرسل بيانات الدخول إلى Supabase،
        ويُحفظ سياق الجلسة محليًا لاستمرار الدخول. تسجيل الخروج لا يحذف الحساب.
      </p>
      <p>
        نعالج المشاريع والمهام والإشعارات وحالة قراءتها والملاحظات والتعليقات
        والملفات والصور والمخططات ونتائج التحليل التي تقدمها أو يتيحها فريقك
        وفق الصلاحيات. تتضمن الملفات محتواها واسمها ونوعها وحجمها ومعرّفات
        ربطها. لا ترفع معلومات لا تملك صلاحية معالجتها.
      </p>
      <p>
        تعالج وحدة المعاملات الحكومية سجلات معاملاتك كما تدخلها أو كما تُقرأ
        من صفحات بلدي أعمال التي تفتحها بنفسك بعد تسجيل دخولك هناك عبر إضافة
        المتصفح أو من ملف تصدير ترفعه: رقم الطلب ونوع الخدمة واسم المستفيد
        والمدينة والتواريخ والحالة وآخر حركة والمرفقات والمواعيد. لا نطلب كلمة
        مرور بلدي ولا نخزنها، ولا نقرأ صفحات بلدي إلا في جلسة متصفحك وبطلبك.
      </p>
      <p>
        تعالج خدمات البوابة والمصادقة معلومات الشبكة والعميل والجلسة والأخطاء
        وتوقيت الاستجابة وبصمة الاتصال التقنية، بما فيها المدينة والبلد
        المستنتجان من عنوان الشبكة، لتشغيل الخدمة وحمايتها ومراقبة الأداء. هذه
        ليست مطالبة بجمع GPS أو معرّف إعلاني. لا يتضمن تنفيذ التطبيق المفحوص
        وظائف إعلانية.
      </p>

      <h2>المزودون ومعالجة الملفات</h2>
      <p>
        نستخدم Supabase للمصادقة وقواعد البيانات وتخزين الملفات، وVercel
        لاستضافة الويب وخدماته. منطقة مشروع قاعدة البيانات الحالية اليابان، وقد
        تجري معالجة أخرى خارجها أو خارج بلدك بواسطة المزودين ومقاوليهم
        الفرعيين.
      </p>
      <p>
        نستخدم Sentry لمعالجة بيانات التشخيص والأعطال (diagnostics/crash data)
        في تطبيق الويب وتطبيق الجوال، لغرض إصلاح الأعطال فقط. لا نرسل بيانات
        شخصية مقصودة إلى Sentry، وتُفعَّل تنقية البيانات ومنع تخزين عناوين
        IP، ومعدل أخذ عينات التتبع صفر فلا يُجرى تتبع للأداء.
      </p>
      <p>
        عند استخدام تحليل المخططات، تُرسل محتويات PDF أو الصور المختارة واسم
        الملف إلى OpenAI لإنتاج التحليل، وتُحفظ النتائج في مساحة العمل. يحدد
        مسار التحليل الحالي store:false، لكنه لا يلغي جميع احتفاظ المزود أو
        سجلات مكافحة الإساءة. لم نثبت إعداد المشاركة الاختيارية لتحسين النماذج
        للحساب المرتبط بمفتاح الخدمة الحالي، لذلك لا نضمن استثناء الملفات
        المرسلة من هذه المشاركة. لا نقدم ضمان Zero Data Retention.
      </p>
      <p>
        قد تتضمن وحدات الويب سجلات عملاء ومحتوى ومعرفة ودخل ومصروفات يدخلها
        المستخدم. محادثات الويب المتكاملة تُرسل النص والسياق المصرح به إلى
        BASOUL AI الذي يستخدم OpenAI في المسار المنشور المفحوص، وقد تُحفظ
        الجلسات والنتائج بحسب نوع الجلسة. لا يحدد مسار المحادثة المفحوص
        store:false صراحةً. لا يعني ذلك أن إصدار Android يوفر جميع وظائف الويب
        أو خدمات دفع أو مصرفية.
      </p>

      <h2>الوصول والأمان</h2>
      <p>
        تتاح بيانات مساحة العمل للأعضاء المصرح لهم وفق العضوية والصلاحيات،
        وتعالج لدى المزودين اللازمين للوظائف المستخدمة. تستخدم المسارات
        المفحوصة HTTPS وضوابط مرتبطة بالمؤسسة والحساب. لا ندعي تشفيرًا من طرف
        إلى طرف أو انعدام المخاطر. نقل البيانات إلى مزود خارجي لا يعني أنها لا
        تُجمع.
      </p>

      <h2>الاحتفاظ والحذف والتصدير</h2>
      <p>
        نحتفظ ببيانات الحساب ومساحة العمل بحسب الحاجة إلى تقديم الخدمة وإدارة
        الوصول ومعالجة الطلبات. لا توجد مدة عامة مثبتة للحذف الآلي لجميع
        الفئات. توجد نسخ استعادة يدوية مشفرة ومقيدة الوصول، منفصلة عن النسخ
        التي يديرها المزودون؛ تُراجع الحاجة إليها وصلاحيتها قبل أي قرار حذف.
        لا نعد بمحو فوري من النسخ الاحتياطية أو سجلات المزودين.
      </p>
      <p>
        من إعدادات الملف الشخصي داخل التطبيق يمكنك تنزيل نسخة من بيانات حسابك
        الشخصية وعضوياتك بصيغة JSON أو CSV دون بيانات أعضاء آخرين، وطلب حذف
        حسابك بتأكيد صريح ومهلة 30 يومًا يمكنك الإلغاء خلالها قبل الحذف
        النهائي لبياناتك الشخصية وعضوياتك؛ المؤسسات المشتركة تبقى لأعضائها.
        ودون تسجيل دخول يمكنك تقديم الطلب من{" "}
        <a href="https://legal.basoul.net/account-deletion/">
          صفحة طلب حذف الحساب
        </a>{" "}
        أو بريد التواصل، ويُعالج يدويًا بعد التحقق من ملكية الحساب والصلاحية
        على السجلات. لا ترسل كلمة مرور أو رمز دخول. تسجيل الطلب لا يعني اكتمال
        الحذف؛ وقد تتطلب البيانات المشتركة إزالة الارتباط الشخصي أو مراجعة
        حقوق الآخرين بدل حذف سجل المؤسسة كاملًا. نوضح في الرد نطاق التنفيذ وأي
        بيانات متبقية وأسبابها.
      </p>
      <p>
        تُتابع الطلبات عند وصولها وتوثق مراحل الاستلام والتحقق والتنفيذ
        والإغلاق. تُراجع سجلات الطلبات كل 90 يومًا كرقابة إضافية، وليست هذه
        مهلة للمعالجة أو وعدًا بمحو البيانات. تُنشر تحديثات السياسة المعتمدة
        هنا مع تاريخها.
      </p>

      <section className="os-legal-en" dir="ltr" lang="en">
        <h1>BASOUL OS Privacy Policy</h1>
        <p className="os-legal-meta">
          Last updated: January 2, 2027. This policy covers BASOUL OS Android,
          Web, APIs and connected backend services. Operator: ELSHENAWY RAFIK
          ELSHENAWY RADWAN. Contact:{" "}
          <a href="mailto:yosseuf.radwan@gmail.com">yosseuf.radwan@gmail.com</a>
          . The service is intended for adults aged 18 and over. The same
          store policy is also published at{" "}
          <a href="https://legal.basoul.net/privacy/">legal.basoul.net/privacy</a>.
        </p>

        <h2>Data and purposes</h2>
        <p>
          We process email addresses, sign-in information, user identifiers,
          organization membership and permissions for authentication, account
          administration and access. Credentials are sent to Supabase, and
          session context is persisted locally to maintain sign-in. Signing
          out does not delete an account.
        </p>
        <p>
          We process projects, tasks, notifications and read state, notes,
          comments, files, images, drawings and analysis results supplied by
          you or made available by your team according to permissions. Files
          include content, name, type, size and linking identifiers. Submit
          only information you are authorized to process.
        </p>
        <p>
          The government-transactions module processes your transaction
          records as you enter them, or as read from Balady Business pages
          you open yourself after signing in there, via the browser extension
          or an export file you upload: request number, service type,
          beneficiary name, city, dates, status, last movement, attachments
          and deadlines. We never ask for or store your Balady password, and
          Balady pages are read only in your browser session at your request.
        </p>
        <p>
          Gateway and authentication services process network addresses,
          client/session information, errors, response timings and technical
          connection fingerprints, including network-inferred city and
          country, for operation, security and performance monitoring. This
          does not establish GPS or advertising-ID collection. No advertising
          functionality was identified in the inspected app implementation.
        </p>

        <h2>Providers and file processing</h2>
        <p>
          We use Supabase for authentication, database and file storage, and
          Vercel for Web hosting and services. The current database project
          region is Japan; other processing by providers and subprocessors
          may occur elsewhere and outside your country.
        </p>
        <p>
          We use Sentry to process diagnostics and crash data from the Web and
          mobile apps, solely to fix faults. We do not intentionally send
          personal data to Sentry; data scrubbing and prevention of
          IP-address storage are enabled, and the trace sample rate is zero,
          so no performance tracing is performed.
        </p>
        <p>
          Drawing analysis sends selected PDF/image content and filenames to
          OpenAI and saves results in the workspace. Current analysis
          requests use store:false; this does not eliminate all provider
          retention or abuse-monitoring logs. We have not verified the
          optional model-improvement sharing setting associated with the
          current service credential, so we cannot guarantee that submitted
          files are excluded from that sharing. We make no Zero Data
          Retention claim.
        </p>
        <p>
          Web modules may hold user-entered client, content, knowledge and
          income/expense records. Integrated Web conversation sends messages
          and authorized context to BASOUL AI, whose inspected deployed path
          uses OpenAI; sessions and results may be saved according to session
          type. The inspected conversation path does not explicitly set
          store:false. Android does not necessarily provide all Web features,
          payment or banking services.
        </p>

        <h2>Access and security</h2>
        <p>
          Authorized workspace members can access records according to
          membership and permissions. Providers process data required for the
          functions used. Inspected service paths use HTTPS and
          account/organization access controls. We do not claim end-to-end
          encryption or freedom from risk. External processing still involves
          data collection.
        </p>

        <h2>Retention, deletion and export</h2>
        <p>
          Account and workspace data are retained according to the need to
          provide services, administer access and handle requests. No
          universal automatic-deletion period has been established.
          Restricted, encrypted manual recovery copies exist separately from
          provider-managed copies; their need and restore suitability are
          reviewed before deletion decisions. We do not promise immediate
          erasure from backups or provider logs.
        </p>
        <p>
          From your profile settings in the app you can download a copy of
          your personal account data and memberships as JSON or CSV, without
          other members&apos; data, and request account deletion with explicit
          confirmation and a 30-day grace period to cancel before your
          personal data and memberships are permanently deleted; shared
          organizations remain for their members. Without signing in, you can
          submit the request from the{" "}
          <a href="https://legal.basoul.net/account-deletion/">
            account-deletion request page
          </a>{" "}
          or contact email; it is handled manually after account-ownership
          and record-authority verification. Do not send passwords or sign-in
          codes. A request is not completed erasure. Shared records may
          require removal of personal links or review of others&apos; rights
          rather than erasing an entire organization record. The response
          explains the scope fulfilled and any retained categories and
          reasons.
        </p>
        <p>
          Requests are followed up on receipt, with receipt, verification,
          fulfillment and closure recorded. A 90-day review of the request
          register is an additional operational control, not a processing
          deadline or erasure promise. Approved policy changes are published
          here with their date.
        </p>
      </section>

      <footer>
        <a href="/welcome">BASOUL OS</a>
        <a href="/terms">شروط الاستخدام / Terms of use</a>
        <a href="https://legal.basoul.net/account-deletion/">
          حذف الحساب / Delete account
        </a>
      </footer>
    </main>
  );
}
