# BASOUL OS — unified final proposed privacy text

**OWNER REVIEW — NOT EFFECTIVE / NOT PUBLISHED.** Owner-approved unified scope: Android com.yosseufradwan.os, BASOUL OS Web, APIs/backend, authentication/storage/database, drawing analysis, operational/security logs and deletion requests. Approval of scope is not final wording/publication approval. Set effective date only at approved publication. Manual backups now have an owner-approved provisional30-day operating target, no automatic deletion or public deadline. Exact OpenAI API Data sharing/account controls remain **OWNER VERIFICATION REQUIRED**; do not infer a training or zero-retention setting. The sections below are proposed copy, not a declaration that all release gates pass.

Read-only account observation now exists: the opened Personal organization has API inputs/outputs sharing enabled for all projects and per-call logging. Its ownership of the BASOUL credentials is **not established**; do not insert either a training/no-training claim for BASOUL traffic. See UNIFIED_PRIVACY_OWNER_REVIEW_2026-11-03.md for the precise outstanding mapping/decision. The Web AI source commit is now matched to the live deployment and its OpenAI selection verified by a health GET.

Owner's desired no-optional-improvement-sharing policy is adopted, but effective enforcement remains unverified. Metadata-only provenance checks found the Supabase secret name/update date, not its provider project. See OPENAI_KEY_PROVENANCE_2026-11-03.md. No phrase below is authorization to change unrelated organization projects or claim the desired policy is already implemented.

## العربية

### المسؤول والنطاق

توضح هذه السياسة كيفية معالجة بيانات منظومة BASOUL OS، بما يشمل تطبيق Android وتطبيق الويب وخدمات API والخدمات الخلفية والمصادقة والتخزين وقواعد البيانات وتحليل الملفات والسجلات التشغيلية والأمنية وطلبات حذف الحساب. نوضح اختلاف المسارات عند اختلاف الممارسة. لا تخص BASOUL Accounting. المسؤول الفرد المسجل في حساب الناشر هو ELSHENAWY RAFIK ELSHENAWY RADWAN. للتواصل بشأن الخصوصية والدعم: yosseuf.radwan@gmail.com. يستهدف التطبيق البالغين من العمر18 عامًا فأكثر.

### البيانات وأغراضها

نعالج البريد الإلكتروني وبيانات تسجيل الدخول ومعرّف الحساب وعضوية المؤسسة والصلاحيات لتوثيق الهوية وإدارة الحساب والوصول. تُرسل بيانات الدخول إلى Supabase للمصادقة. يحتفظ التطبيق بالجلسة والسياق محليًا لاستمرار الدخول؛ تسجيل الخروج ليس حذفًا للحساب.

نعالج بيانات المشاريع والمهام والإشعارات وحالة قراءتها والملاحظات والتعليقات والملفات والمخططات ونتائج مراجعتها التي تختار إدخالها أو يتيحها فريقك وفق الصلاحيات. تتضمن الملفات المختارة محتواها واسمها ونوعها وحجمها ومعرّفات الربط. قد يحتوي المحتوى على بيانات أشخاص؛ لا تقدم معلومات لا تملك صلاحية معالجتها.

قد تتضمن وحدات الويب بيانات عملاء ومحتوى ومعرفة وسجلات دخل ومصروفات يدخلها المستخدم؛ وجودها لا يعني أن إصدار Android يقدم خدمات دفع أو خدمات مصرفية. عند استخدام محادثة الويب المتكاملة، يمر نص الرسائل وسياق المعرفة أو الذاكرة المصرح به إلى خدمة BASOUL AI المرتبطة، التي تستخدم OpenAI في المسار المنشور المفحوص. قد تحفظ رسائل الجلسات ونتائجها في قاعدة البيانات بحسب نوع الجلسة وإعدادها. لا يُعمّم إعداد تحليل المخططات store:false على المحادثات؛ مسار المحادثة المفحوص لا يحدد ذلك الإعداد صراحةً. لا تُدرج موائمات النماذج الأخرى الموجودة في الكود باعتبارها مزودين نشطين دون دليل.

تعالج خدمات الاتصال والمصادقة معلومات تقنية، منها عنوان الشبكة ومعلومات عميل الاتصال والجلسة والأخطاء وتوقيت الاستجابة وبصمة اتصال تقنية. تتضمن سجلات البوابة بلدًا ومدينة مستنتجين من الشبكة. يُستخدم ذلك لتشغيل الخدمة وحمايتها ومراقبة أدائها ومعالجة الأخطاء، ولا يعني تتبع GPS أو جمع معرّف إعلاني. لا يتضمن التنفيذ المفحوص نظامًا إعلانيًا؛ ولا تعني هذه العبارة غياب سجلات مزودي الخدمة.

### المزودون والوصول

نستخدم Supabase للمصادقة وقاعدة البيانات وتخزين الملفات. منطقة مشروع قاعدة البيانات الحالية هي اليابان؛ لا يعني ذلك أن جميع المعالجة لدى كل المزودين محصورة فيها. تعتمد الخدمات على بنية اتصال ومعالجة لدى المزودين ومقاوليهم الفرعيين. تُستضاف صفحات الويب المساندة على Vercel وتخضع طلباتها لمعالجة الاستضافة التقنية.

عندما تختار رفع مخطط لتحليله، تسترجع وظيفة التحليل الملف من التخزين وترسل محتوى PDF أو الصورة واسم الملف إلى OpenAI لإنتاج نتائج التحليل، ثم تحفظ النتائج في مساحة العمل. لا تعني معالجة الملف خارج الجهاز أن حذف الحساب يمحو جميع نسخ المزود فورًا. إعداد طلب التحليل الحالي هو store:false، لكنه لا يثبت انعدام سجلات إساءة الاستخدام أو ترتيبات الاحتفاظ الأخرى. راجع معلومات المزود عن معالجة البيانات: https://developers.openai.com/api/docs/guides/your-data . لا تتضمن هذه السياسة ضمانًا بأن ترتيبات خاصة مثل Zero Data Retention مفعلة للحساب.

تتاح سجلات مساحة العمل للأعضاء المصرح لهم حسب صلاحيات المؤسسة، وتعالج بيانات الخدمة لدى المزودين اللازمين للوظائف المستخدمة. توضّح إقرارات المتجر فئات الجمع والنقل التي تنطبق على التطبيق؛ ولا تعني معالجة مزود الخدمة عدم جمع البيانات أصلًا. قد تُعالج البيانات خارج السعودية ومصر بحسب مناطق الخدمات ومقاوليها الفرعيين.

### الاحتفاظ وطلبات الحقوق

معيار الاحتفاظ المعتمد هو الحاجة إلى تقديم الخدمة وإدارة مساحة العمل والحساب ومعالجة الطلبات. لم يثبت حذف آلي عام بعد مدة ثابتة. لا نفترض استثناءً قانونيًا للاحتفاظ دون تحديد نوع البيانات والأساس والمدة. نراجع طلبات الحذف عند وصولها، ونسجل مراحل الاستلام والتحقق ومراجعة النطاق والتنفيذ والإغلاق بحسب ما نُفذ فعليًا. تُراجع سجلات الطلبات كل90 يومًا كرقابة إضافية، وليس كمهلة لمعالجة طلب أو وعد بمحو السجل بعد90 يومًا. لا يُعتمد احتفاظ غير محدود افتراضيًا.

يمكنك التواصل عبر بريد الدعم بشأن الحساب أو بياناتك وطلب مراجعة تصحيحها أو حذفها. لا تطلب كلمة مرور أو رمز تسجيل دخول في هذه المراسلات. نتحقق من ملكية الحساب ومن الصلاحية على البيانات المطلوبة قبل أي إجراء. لا يوفر هذا الإصدار حذفًا آليًا للحساب، ولا يعني إرسال طلب أو إزالة عضوية مؤسسة أو أرشفة سجل اكتمال الحذف. لا يجوز أن يمحو طلب فرد بيانات مشتركة يملك آخرون حقوقًا فيها؛ تتطلب معالجة هذه العلاقات مراجعة منفصلة، دون افتراض استثناء دائم لجميع البيانات الشخصية.

توجد نسخ استعادة يدوية مشفرة ومقيدة الوصول، منفصلة عن النسخ التي يديرها مزودو الخدمة. تُراجع تواريخها وصلاحيتها للاستعادة والحاجة التشغيلية إليها قبل أي قرار حذف؛ ولا تُحذف النسخة الحالية تلقائيًا. لا نعد بمحو فوري للبيانات من جميع نسخ الاستعادة أو سجلات المزودين، ولا ننسب مدة نسخ الخطة المدفوعة إلى مشروع لا يستخدمها. لا يمثل الهدف التشغيلي الداخلي للنسخ مهلة حذف منشورة لجميع البيانات أو نسخ المزودين.

### الأمان والتغييرات

تستخدم مسارات الخدمة المفحوصة HTTPS وضوابط حساب ومؤسسة وصلاحيات. لا تمثل هذه السياسة ضمانًا بانعدام المخاطر أو تشفيرًا من طرف إلى طرف أو تدقيقًا شاملًا لتشفير بيانات الجهاز. تُنشر التغييرات المعتمدة على هذه الصفحة مع تاريخ سريانها؛ لا تعِد هذه المسودة بإشعارات بريد آلية غير مطبقة.

## English

### Operator and scope

This policy describes BASOUL OS across Android, Web, APIs/backend services, authentication, storage/database, file analysis, operational/security logs and account-deletion requests. Differences between platforms are identified where practices differ. It does not concern BASOUL Accounting. The individual recorded in the publisher's legal-name field is ELSHENAWY RAFIK ELSHENAWY RADWAN. Privacy and support contact: yosseuf.radwan@gmail.com. The app is intended for adults aged18 and over.

### Data and purposes

We process email addresses, sign-in information, account identifiers, organization membership and permissions to authenticate users and manage accounts and access. Sign-in information is transmitted to Supabase for authentication. The app persists the session and organization context locally to maintain access; signing out does not delete the account.

We process projects, tasks, notifications and read state, notes, comments, selected files/drawings and review results supplied by you or made available by your team according to permissions. Selected files include their content, name, type, size and linking identifiers. Content may contain other people's personal information; submit only information you are authorized to process.

Web modules may contain user-entered client, content, knowledge and income/expense records; these do not establish payment or banking services in Android. Integrated Web conversation sends message text and authorized knowledge/memory context to the connected BASOUL AI service, whose inspected live path uses OpenAI. Session messages/results may be stored according to session type/settings. Drawing analysis's store:false setting is not generalized to conversations: the inspected conversation path does not explicitly set it. Other model adapters present in source are not represented as active providers without evidence.

Connection and authentication services process technical information including network addresses, client/session information, errors, response timings and a technical connection fingerprint. Gateway records include country and city inferred from the network. This supports service operation, protection, performance monitoring and troubleshooting; it does not establish GPS tracking or advertising-ID collection. No advertising system was identified in the inspected app implementation; that does not mean service-provider logging is absent.

### Providers and access

Supabase provides authentication, database and file storage. The database project's current region is Japan; this does not guarantee that all processing by every provider stays there. Providers and their subprocessors supply networking and processing infrastructure. Supporting Web pages are hosted by Vercel and their requests undergo hosting-related technical processing.

When you select a drawing for analysis, the analysis function retrieves it from Storage and sends PDF/image content and the filename to OpenAI to produce results, which are saved in the workspace. Account deletion does not establish immediate deletion of every provider copy. Current analysis requests use store:false; that is not proof of no abuse-monitoring logs or other retention. Provider information is available at https://developers.openai.com/api/docs/guides/your-data . This policy does not promise that special arrangements such as Zero Data Retention are enabled for the account.

Workspace records are available to authorized members according to organization permissions and are processed by providers needed for the functions used. Store declarations identify applicable collection and transfer categories; provider processing does not mean no data is collected. Processing may occur outside Saudi Arabia and Egypt according to provider/subprocessor locations.

### Retention and rights requests

The adopted retention criterion is necessity to provide the service, manage accounts/workspaces and handle requests. No general automatic deletion after a fixed interval has been established. No legal retention exception is assumed without a data category, basis and duration. Requests are followed up on receipt; receipt, verification, scope review, execution and closure are recorded according to what actually occurred. Request-register review every90 days is an additional control, not a processing deadline or a promise to erase the register after90 days. Indefinite retention is not adopted by default.

Contact support about your account or personal data and to request review of correction or deletion. Do not send a password or sign-in code. We verify account ownership and authority over the requested data before action. This release provides no automatic account deletion. Sending a request, removing membership or archiving a record does not establish completed deletion. An individual request must not erase shared records over which others have rights; these relationships need separate review, without assuming a permanent exception for all personal data.

Restricted encrypted manual recovery copies exist separately from provider-managed copies. Their dates, restore eligibility and operational need are reviewed before any deletion decision; the current copy is not automatically deleted. We make no promise of immediate erasure from every recovery copy/provider log, and do not attribute a paid-plan backup period to a project not using it. An internal manual-copy target is not a published deadline for erasing all data or provider copies.

### Security and changes

Inspected service paths use HTTPS and account/organization permission controls. This is not a guarantee of zero risk, end-to-end encryption or a comprehensive audit of device-data encryption. Approved changes will appear on this page with their effective date; this draft promises no unimplemented automated email notices.

## Phase 1 execution update — 2026-11-03

Supersedes earlier plan-only creation status: BASOUL OS project was created in Personal (org-FG9HTAqq52RvZ5p5GYWTFiDX), project proj_8fmckiNFmDxM9x9BNZTLfA9j. Current org API input/output sharing remains Enabled for all projects. A project-only override was not verified; the available selected-project organization control requires separate approval because future-project inheritance changes. No sharing change, key creation, production secret switch or hosted test occurred. Synthetic PNG fixture prepared locally only. See OPENAI_CONTROLLED_REPLACEMENT_PHASE1_2026-11-03.md. Unified privacy / Data Safety no-sharing claims remain unapproved and unproven for the active credentials. Production HOLD.

## Scoped sharing applied and persisted — 2026-11-03

Supersedes the earlier browser blocker and sharing-approval pending status. Following explicit owner approval, the browser native UI fallback succeeded. Full project list after clearing Active filter contained exactly Default project, YOSSEUF R1 and BASOUL OS. Before change, API input/output sharing was All projects. Saved Selected projects with only Default project (proj_DLEnoWNqeKy41XbFxVOPZLCb) and YOSSEUF R1 (proj_fCVd6ahnEix79GQgMvaedrSO). BASOUL OS (proj_8fmckiNFmDxM9x9BNZTLfA9j) was excluded. Reloaded the page and verified the same persisted list; feedback and eval/fine-tuning sharing remained Disabled. PASS for the new project's optional improvement-sharing opt-out. Future projects are not assumed automatically included.

Private proof: E:\Codex\Backups\BASOUL-OS\play-launch-20261028\openai-scoped-sharing-saved-20261103.png.

No API key created at this checkpoint. Secure target picker is the next step, not proof of creation or least-privilege permissions. Plaintext env-file writes remain unauthorized; confirm direct secure storage before credential issuance. Existing production key provenance remains unknown and unchanged. This new-project setting does not establish current production or Web BASOUL AI no-sharing behavior. No ZDR claim, hosted test, Production secret switch, Build 35 or policy publication. Production HOLD.
